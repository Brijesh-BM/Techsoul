"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { CommentKind } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { str } from "@/lib/form-data";
import { getCurrentUser, type CurrentUser } from "@/modules/auth/dal";
import { toFieldErrors, type FormState } from "@/modules/auth/schemas";
import { createRevision } from "@/modules/problems/service";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { notifyRequirementsChanged } from "./notify";
import { notify, type NotifyInput } from "@/modules/notifications/notify";
import { awardReputation } from "@/modules/reputation/service";
import { extractMentions } from "./rules";
import { commentsPerDay, excerpt, LIMITS, WORKSPACE_OPEN_STATUSES } from "./rules";
import { getJoinableProblem, getPublicProblem, refreshProblemCounters, touchParticipant } from "./service";

const refresh = (problemId: string) => {
  revalidatePath(`/problems/${problemId}`);
  revalidatePath("/explore");
};

/** Participation and discussion need a verified, active account (Blueprint E.8 level 1). */
async function requireVerified(): Promise<CurrentUser | FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in to take part." };
  if (!user.emailVerified) return { message: "Verify your email to take part. You can resend the link from Settings." };
  return user;
}
const isUser = (v: CurrentUser | FormState): v is CurrentUser => "id" in v;

async function participationLimit(userId: string): Promise<FormState | null> {
  const limit = await consumeRateLimit(`participation:${userId}`, 60, 3600);
  return limit.ok ? null : { message: `Too many changes. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };
}

// ── Participation (v1 §8.3, Blueprint D.4) ────────────────────

/** "I'm interested": follow the problem and get updates. Not an attempt. */
export async function followProblemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerified();
  if (!isUser(user)) return user;
  const problem = await getJoinableProblem(str(formData, "problemId"));
  if (!problem) return { message: "This problem isn't open for participation." };
  if (problem.creatorId === user.id) return { message: "You created this problem." };
  const limited = await participationLimit(user.id);
  if (limited) return limited;

  await db.$transaction(async (tx) => {
    const existing = await tx.workspaceParticipant.findUnique({ where: { problemId_userId: { problemId: problem.id, userId: user.id } } });
    if (existing && !existing.leftAt) return; // already following or working
    await tx.workspaceParticipant.upsert({
      where: { problemId_userId: { problemId: problem.id, userId: user.id } },
      create: { problemId: problem.id, userId: user.id, kind: "INTERESTED" },
      update: { kind: "INTERESTED", leftAt: null, etaAt: null, planNote: null, startedAt: null, lastActivityAt: new Date() },
    });
    await refreshProblemCounters(tx, problem.id, false);
  });
  refresh(problem.id);
  return { ok: true };
}

const workSchema = z.object({
  eta: z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null;
      const date = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T23:59:59.000Z`) : new Date(NaN);
      const max = Date.now() + 366 * 24 * 3600 * 1000;
      if (Number.isNaN(date.getTime()) || date.getTime() < Date.now() - 24 * 3600 * 1000 || date.getTime() > max) {
        ctx.addIssue({ code: "custom", message: "Choose a date within the next 12 months." });
        return z.NEVER;
      }
      return date;
    }),
  planNote: z.string().trim().max(LIMITS.planNote.max, `Keep the plan under ${LIMITS.planNote.max} characters.`).transform((v) => v || null),
});

/** "Start working" (or update the plan): declares a non-exclusive attempt (D.4). */
export async function startWorkingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerified();
  if (!isUser(user)) return user;
  const problem = await getJoinableProblem(str(formData, "problemId"));
  if (!problem) return { message: "This problem isn't open for participation." };
  if (problem.creatorId === user.id) return { message: "You can't work on your own problem." };
  const parsed = workSchema.safeParse({ eta: str(formData, "eta"), planNote: str(formData, "planNote") });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const limited = await participationLimit(user.id);
  if (limited) return limited;

  await db.$transaction(async (tx) => {
    const existing = await tx.workspaceParticipant.findUnique({ where: { problemId_userId: { problemId: problem.id, userId: user.id } } });
    const alreadyWorking = existing?.kind === "WORKING" && !existing.leftAt;
    const now = new Date();
    await tx.workspaceParticipant.upsert({
      where: { problemId_userId: { problemId: problem.id, userId: user.id } },
      create: { problemId: problem.id, userId: user.id, kind: "WORKING", etaAt: parsed.data.eta, planNote: parsed.data.planNote, startedAt: now },
      update: {
        kind: "WORKING",
        leftAt: null,
        etaAt: parsed.data.eta,
        planNote: parsed.data.planNote,
        lastActivityAt: now,
        ...(alreadyWorking ? {} : { startedAt: now }),
      },
    });
    if (!alreadyWorking) {
      await tx.problemActivity.create({ data: { problemId: problem.id, actorId: user.id, type: "PARTICIPANT_STARTED" } });
    }
    await refreshProblemCounters(tx, problem.id, !alreadyWorking);
    return alreadyWorking;
  }).then((alreadyWorking) => {
    if (!alreadyWorking) {
      after(() =>
        notify({
          userId: problem.creatorId,
          type: "problem.joined",
          title: `Someone started working on “${problem.title}”`,
          body: `${user.displayName} started working on your problem.`,
          url: `/problems/${problem.id}`,
        }),
      );
    }
  });
  refresh(problem.id);
  return { ok: true, message: "Saved." };
}

/**
 * "Stop working" keeps following as interested; "unfollow" leaves entirely. Rows are kept (D.4).
 * Allowed in any status, so people can always step away.
 */
export async function leaveProblemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const problemId = str(formData, "problemId");
  const mode = str(formData, "mode") === "unfollow" ? "unfollow" : "stop";
  const participant = await db.workspaceParticipant.findUnique({ where: { problemId_userId: { problemId, userId: user.id } } });
  if (!participant || participant.leftAt) return { ok: true };

  await db.$transaction(async (tx) => {
    const wasWorking = participant.kind === "WORKING";
    await tx.workspaceParticipant.update({
      where: { id: participant.id },
      data: mode === "unfollow" ? { leftAt: new Date() } : { kind: "INTERESTED", etaAt: null, planNote: null },
    });
    if (wasWorking) await tx.problemActivity.create({ data: { problemId, actorId: user.id, type: "PARTICIPANT_LEFT" } });
    await refreshProblemCounters(tx, problemId, false);
  });
  refresh(problemId);
  return { ok: true };
}

/** "Still working": resets the inactivity clock without posting anything. */
export async function stillWorkingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerified();
  if (!isUser(user)) return user;
  const problemId = str(formData, "problemId");
  await db.$transaction(async (tx) => {
    await tx.workspaceParticipant.updateMany({
      where: { problemId, userId: user.id, kind: "WORKING", leftAt: null },
      data: { lastActivityAt: new Date() },
    });
    await refreshProblemCounters(tx, problemId, false);
  });
  refresh(problemId);
  return { ok: true, message: "Thanks — your attempt is active again." };
}

// ── Discussion (v1 §8.5) ──────────────────────────────────────

const commentSchema = z.object({
  kind: z.enum(CommentKind).catch("COMMENT"),
  body: z
    .string()
    .trim()
    .min(LIMITS.comment.min, "Write a little more.")
    .max(LIMITS.comment.max, `Keep comments under ${LIMITS.comment.max.toLocaleString()} characters.`),
});

export async function postCommentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerified();
  if (!isUser(user)) return user;
  const problem = await getJoinableProblem(str(formData, "problemId"));
  if (!problem) return { message: "Discussion is closed for this problem." };
  const parsed = commentSchema.safeParse({ kind: str(formData, "kind") || "COMMENT", body: str(formData, "body") });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values: { body: str(formData, "body") } };

  const parentId = str(formData, "parentId") || null;
  let parentAuthorId: string | null = null;
  if (parentId) {
    const parent = await db.comment.findFirst({
      where: { id: parentId, problemId: problem.id },
      select: { parentId: true, authorId: true, deletedAt: true, removedAt: true },
    });
    if (!parent || parent.deletedAt || parent.removedAt) return { message: "The comment you replied to no longer exists." };
    if (parent.parentId) return { message: "Replies can't be nested further." };
    parentAuthorId = parent.authorId;
  }

  const limit = await consumeRateLimit(`comment:${user.id}`, commentsPerDay(user.trustLevel), 24 * 3600);
  if (!limit.ok) return { message: `You've reached today's comment limit. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.`, values: { body: parsed.data.body } };

  await db.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: { problemId: problem.id, authorId: user.id, parentId, kind: parentId ? "COMMENT" : parsed.data.kind, body: parsed.data.body },
      select: { id: true },
    });
    if (!parentId) {
      await tx.problemActivity.create({
        data: { problemId: problem.id, actorId: user.id, type: "DISCUSSION_STARTED", data: { commentId: comment.id, excerpt: excerpt(parsed.data.body) } },
      });
    }
    await touchParticipant(tx, problem.id, user.id);
    await refreshProblemCounters(tx, problem.id);
  });
  // v1 §15: tell the creator, the parent author and anyone mentioned — once each, never the author.
  const body = parsed.data.body;
  after(async () => {
    const url = `/problems/${problem.id}?tab=discussion`;
    const told = new Set<string>([user.id]);
    const notes: NotifyInput[] = [];
    if (parentAuthorId && !told.has(parentAuthorId)) {
      told.add(parentAuthorId);
      notes.push({ userId: parentAuthorId, type: "comment.reply", title: `New reply on “${problem.title}”`, body: `${user.displayName} replied to your comment.`, url });
    }
    if (!told.has(problem.creatorId)) {
      told.add(problem.creatorId);
      notes.push({ userId: problem.creatorId, type: "comment.new", title: `New ${parsed.data.kind === "QUESTION" && !parentId ? "question" : "comment"} on “${problem.title}”`, body: `${user.displayName} wrote in the discussion.`, url });
    }
    const names = extractMentions(body);
    if (names.length) {
      const mentioned = await db.user.findMany({ where: { usernameKey: { in: names }, status: "ACTIVE" }, select: { id: true } });
      for (const m of mentioned) {
        if (told.has(m.id)) continue;
        told.add(m.id);
        notes.push({ userId: m.id, type: "comment.mention", title: `You were mentioned on “${problem.title}”`, body: `${user.displayName} mentioned you in the discussion.`, url });
      }
    }
    await notify(notes);
  });
  refresh(problem.id);
  return { ok: true };
}

async function ownEditableComment(commentId: string, userId: string) {
  const comment = await db.comment.findFirst({
    where: { id: commentId, authorId: userId, deletedAt: null, removedAt: null },
    select: { id: true, problemId: true, clarification: { select: { unpinnedAt: true } }, problem: { select: { status: true } } },
  });
  if (!comment) return { error: "This comment can't be changed." } as const;
  if (comment.clarification && !comment.clarification.unpinnedAt) {
    return { error: "Pinned clarifications are part of the requirements and can't be changed." } as const;
  }
  if (!WORKSPACE_OPEN_STATUSES.includes(comment.problem.status)) return { error: "Discussion is closed for this problem." } as const;
  return { comment } as const;
}

export async function editCommentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerified();
  if (!isUser(user)) return user;
  const found = await ownEditableComment(str(formData, "commentId"), user.id);
  if ("error" in found) return { message: found.error };
  const parsed = commentSchema.shape.body.safeParse(str(formData, "body"));
  if (!parsed.success) return { fieldErrors: { body: parsed.error.issues[0].message } };
  await db.$transaction([
    db.comment.update({ where: { id: found.comment.id }, data: { body: parsed.data, editedAt: new Date() } }),
    // Keep the timeline excerpt in step with the edited text.
    db.problemActivity.updateMany({
      where: { problemId: found.comment.problemId, type: "DISCUSSION_STARTED", data: { path: ["commentId"], equals: found.comment.id } },
      data: { data: { commentId: found.comment.id, excerpt: excerpt(parsed.data) } },
    }),
  ]);
  refresh(found.comment.problemId);
  return { ok: true };
}

export async function deleteCommentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerified();
  if (!isUser(user)) return user;
  const found = await ownEditableComment(str(formData, "commentId"), user.id);
  if ("error" in found) return { message: found.error };
  await db.$transaction(async (tx) => {
    await tx.comment.update({ where: { id: found.comment.id }, data: { body: "", deletedAt: new Date() } });
    // Deleted text must not live on in the public timeline.
    await tx.problemActivity.updateMany({
      where: { problemId: found.comment.problemId, type: "DISCUSSION_STARTED", data: { path: ["commentId"], equals: found.comment.id } },
      data: { data: { commentId: found.comment.id, deleted: true } },
    });
    await refreshProblemCounters(tx, found.comment.problemId, false);
  });
  refresh(found.comment.problemId);
  return { ok: true };
}

// ── Clarifications (Blueprint D.4, E.3) ───────────────────────

/** The creator pins a comment as a clarification: it becomes part of the requirements. */
export async function pinClarificationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerified();
  if (!isUser(user)) return user;
  const comment = await db.comment.findFirst({
    where: { id: str(formData, "commentId"), deletedAt: null, removedAt: null },
    select: { id: true, body: true, problemId: true, authorId: true, clarification: { select: { id: true, unpinnedAt: true } } },
  });
  const problem = comment ? await getJoinableProblem(comment.problemId) : null;
  if (!comment || !problem) return { message: "This comment can't be pinned." };
  if (problem.creatorId !== user.id) return { message: "Only the problem creator can pin clarifications." };
  if (comment.clarification && !comment.clarification.unpinnedAt) return { ok: true };
  const pinned = await db.clarification.count({ where: { problemId: problem.id, unpinnedAt: null } });
  if (pinned >= LIMITS.pinnedClarifications) return { message: `A problem can have at most ${LIMITS.pinnedClarifications} pinned clarifications.` };

  const summary = `Clarification: ${excerpt(comment.body, 120)}`;
  const revision = await db.$transaction(async (tx) => {
    // Pin first so the revision snapshot includes it.
    await tx.clarification.upsert({
      where: { commentId: comment.id },
      create: { problemId: problem.id, commentId: comment.id, pinnedById: user.id, revision: 0 },
      update: { unpinnedAt: null, pinnedById: user.id, createdAt: new Date() },
    });
    const number = await createRevision(tx, problem.id, user.id, summary, { type: "CLARIFICATION_PINNED" });
    await tx.clarification.update({ where: { commentId: comment.id }, data: { revision: number } });
    // E.7: +5 when the creator pins someone else's reply as a clarification (once per comment).
    if (comment.authorId !== user.id) {
      await awardReputation(tx, [{ userId: comment.authorId, amount: 5, reason: "CLARIFICATION_PINNED", sourceType: "Comment", sourceId: comment.id }]);
    }
    return number;
  });
  after(() => notifyRequirementsChanged(problem.id, revision, summary, user.id));
  refresh(problem.id);
  return { ok: true };
}

export async function unpinClarificationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerified();
  if (!isUser(user)) return user;
  const clarification = await db.clarification.findFirst({
    where: { commentId: str(formData, "commentId"), unpinnedAt: null },
    select: { id: true, problemId: true, comment: { select: { body: true } } },
  });
  const problem = clarification ? await getPublicProblem(clarification.problemId) : null;
  if (!clarification || !problem) return { ok: true };
  if (problem.creatorId !== user.id) return { message: "Only the problem creator can unpin clarifications." };
  if (!WORKSPACE_OPEN_STATUSES.includes(problem.status)) return { message: "Requirements can't change after the problem is finished." };

  const summary = `Removed clarification: ${excerpt(clarification.comment.body, 110)}`;
  const revision = await db.$transaction(async (tx) => {
    await tx.clarification.update({ where: { id: clarification.id }, data: { unpinnedAt: new Date() } });
    return createRevision(tx, problem.id, user.id, summary, { type: "CLARIFICATION_UNPINNED" });
  });
  after(() => notifyRequirementsChanged(problem.id, revision, summary, user.id));
  refresh(problem.id);
  return { ok: true };
}
