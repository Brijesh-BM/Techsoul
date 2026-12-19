"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { CloseReason, CriterionResult, type ReviewDecision } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { bool, str } from "@/lib/form-data";
import { getCurrentUser } from "@/modules/auth/dal";
import type { FormState } from "@/modules/auth/schemas";
import { notify, type NotifyInput } from "@/modules/notifications/notify";
import { ACCEPTING_STATUSES, PENDING_STATUSES, scores } from "@/modules/solutions/rules";
import { refreshReviewState, refreshSolutionCount, transition } from "@/modules/solutions/service";
import { inactiveCutoff } from "@/modules/workspace/rules";
import { awardReputation } from "@/modules/reputation/service";
import { APPEAL_RESPONSE_DAYS, canAppeal, CLOSE_REASONS, REVIEW_LIMITS, unmetAcceptanceErrors, validateReview } from "./rules";

type Tx = Prisma.TransactionClient;

const refresh = (solutionId: string, problemId: string) => {
  revalidatePath(`/solutions/${solutionId}`);
  revalidatePath(`/problems/${problemId}`);
  revalidatePath("/my-solutions");
  revalidatePath("/my-problems");
  revalidatePath("/explore");
};

/** The solution with what a review needs, if the viewer is the problem creator. */
async function loadForCreator(solutionId: string, creatorId: string) {
  if (!solutionId || solutionId.length > 40) return null;
  const solution = await db.solution.findUnique({
    where: { id: solutionId },
    include: {
      problem: { select: { id: true, title: true, status: true, visibility: true, creatorId: true, criteria: { orderBy: { order: "asc" }, select: { id: true, text: true, required: true } } } },
      versions: {
        where: { submittedAt: { not: null } },
        orderBy: { number: "desc" },
        take: 1,
        include: {
          license: true,
          assessments: { where: { by: "SOLVER" }, orderBy: { criterionIndex: "asc" }, select: { criterionText: true, criterionId: true, required: true } },
        },
      },
      solver: { select: { id: true } },
    },
  });
  if (!solution || solution.removedAt || solution.problem.creatorId !== creatorId || !solution.versions[0]) return null;
  const version = solution.versions[0];
  // E.3: review against the criteria the version was submitted under (copied into its self-check).
  const criteria = version.assessments.length
    ? version.assessments.map((a) => ({ id: a.criterionId, text: a.criterionText, required: a.required }))
    : solution.problem.criteria;
  return { ...solution, version, criteria };
}
type Loaded = NonNullable<Awaited<ReturnType<typeof loadForCreator>>>;

/**
 * D.6: opening a solution marks it "Under review" and tells the solver. Idempotent.
 * The viewer comes from the session — never from an argument (this file's exports are endpoints).
 */
export async function markUnderReview(solutionId: string) {
  const viewer = await getCurrentUser();
  if (!viewer || typeof solutionId !== "string") return;
  const viewerId = viewer.id;
  const s = await loadForCreator(solutionId, viewerId);
  if (!s || (s.status !== "SUBMITTED" && s.status !== "REVISED")) return;
  try {
    await db.$transaction((tx) => transition(tx, s, "UNDER_REVIEW", viewerId, null));
  } catch {
    return; // someone else moved it meanwhile
  }
  after(() =>
    notify({
      userId: s.solverId,
      type: "solution.review_started",
      title: `Your solution is being reviewed`,
      body: `the creator of “${s.problem.title}” started reviewing your solution.`,
      url: `/solutions/${s.id}`,
    }),
  );
}

/** Explicit creator action to mark a submitted/revised solution "Under review" (replaces GET side-effect). */
export async function startReviewAction(formData: FormData): Promise<void> {
  const solutionId = str(formData, "solutionId");
  await markUnderReview(solutionId);
  revalidatePath(`/solutions/${solutionId}`);
}

/** What the creator typed, so a refused submit doesn't wipe the form. */
const typedValues = (formData: FormData) =>
  Object.fromEntries([...formData].filter((e): e is [string, string] => typeof e[1] === "string"));

/** Scorecard rows from the form: sc.<i> and scn.<i>. */
function readScorecard(formData: FormData, criteria: { id: string | null; text: string; required: boolean }[]) {
  return criteria.map((c, i) => {
    const r = str(formData, `sc.${i}`);
    return {
      index: i,
      id: c.id,
      required: c.required,
      text: c.text,
      result: (Object.values(CriterionResult) as string[]).includes(r) ? (r as CriterionResult) : null,
      note: str(formData, `scn.${i}`).trim().slice(0, 500) || null,
    };
  });
}

async function saveScorecard(tx: Tx, versionId: string, rows: ReturnType<typeof readScorecard>) {
  await tx.criterionAssessment.deleteMany({ where: { versionId, by: "CREATOR" } });
  await tx.criterionAssessment.createMany({
    data: rows
      .filter((r) => r.result)
      .map((r) => ({ versionId, by: "CREATOR" as const, criterionIndex: r.index, criterionId: r.id, required: r.required, criterionText: r.text, result: r.result!, note: r.note })),
  });
}

/**
 * Acceptance (D.8): grant and freeze the license, resolve the problem, mark every other pending
 * solution "Not selected", record activity, award reputation. Returns the notifications to send.
 */
async function acceptInTx(tx: Tx, s: Loaded, reviewerId: string, feedback: string): Promise<NotifyInput[]> {
  const now = new Date();
  const license = s.version.license;
  await tx.review.create({
    data: {
      solutionId: s.id,
      versionId: s.version.id,
      reviewerId,
      decision: "ACCEPT",
      feedback,
      licenseId: license?.id ?? null,
      licenseSnapshot: license ? { id: license.id, name: license.name, summary: license.summary, url: license.url, grantedAt: now.toISOString() } : undefined,
    },
  });
  const autoPublish = s.problem.visibility === "PUBLIC";
  await transition(tx, s, "ACCEPTED", reviewerId, feedback || null, {
    acceptedAt: now,
    ...(autoPublish ? { isPublished: true, publishedAt: s.publishedAt ?? now } : {}),
  });
  // Conditional write: two acceptances at the same moment must not both win.
  const resolved = await tx.problem.updateMany({
    where: { id: s.problem.id, status: { in: ACCEPTING_STATUSES } },
    data: { status: "RESOLVED", resolvedSolutionId: s.id, resolvedAt: now, lastActivityAt: now },
  });
  if (resolved.count !== 1) throw new Error("This problem is already finished. Reload and try again.");

  const others = await tx.solution.findMany({
    where: { problemId: s.problem.id, id: { not: s.id }, status: { in: PENDING_STATUSES }, removedAt: null },
    select: { id: true, status: true, solverId: true },
  });
  for (const o of others) await transition(tx, o, "NOT_SELECTED", null, "The problem was resolved with another solution.");
  await tx.appeal.updateMany({ where: { solutionId: { in: others.map((o) => o.id) }, status: "OPEN" }, data: { status: "UNANSWERED" } });

  await tx.problemActivity.createMany({
    data: [
      { problemId: s.problem.id, actorId: reviewerId, type: "SOLUTION_ACCEPTED", data: { solutionId: s.id }, createdAt: now },
      { problemId: s.problem.id, actorId: reviewerId, type: "PROBLEM_RESOLVED", createdAt: new Date(now.getTime() + 1) },
    ],
  });
  await refreshSolutionCount(tx, s.problem.id);
  await awardReputation(tx, [
    { userId: s.solverId, amount: 100, reason: "SOLUTION_ACCEPTED", sourceType: "Solution", sourceId: s.id },
    ...(autoPublish && !s.publishedAt ? [{ userId: s.solverId, amount: 10, reason: "SOLUTION_PUBLISHED", sourceType: "Solution", sourceId: s.id }] : []),
    { userId: reviewerId, amount: 15, reason: "PROBLEM_RESOLVED", sourceType: "Problem", sourceId: s.problem.id },
  ]);

  return [
    {
      userId: s.solverId,
      type: "solution.accepted",
      title: `Your solution was accepted 🎉`,
      body: autoPublish
        ? `the creator of “${s.problem.title}” accepted your solution. It is now live in your public portfolio (you can unpublish it anytime).`
        : `the creator of “${s.problem.title}” accepted your solution. It now appears in your portfolio, and you can choose to publish it.`,
      url: `/solutions/${s.id}`,
      email: true,
    },
    ...others.map((o) => ({
      userId: o.solverId,
      type: "solution.not_selected",
      title: `“${s.problem.title}” was resolved`,
      body: "the problem was resolved with another approach. Thank you for your work — you keep all rights to your solution, and you can publish it publicly if you like.",
      url: `/solutions/${o.id}`,
      email: true,
    })),
  ];
}

// ── Decide ─────────────────────────────────────────────────────

export async function reviewSolutionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const s = await loadForCreator(str(formData, "solutionId"), user.id);
  if (!s) return { message: "Only the problem creator can review this solution." };
  if (!["SUBMITTED", "UNDER_REVIEW", "REVISED"].includes(s.status)) return { message: "This solution isn't waiting for a review." };
  if (!ACCEPTING_STATUSES.includes(s.problem.status)) return { message: "This problem is already finished." };

  const decision = str(formData, "decision") as ReviewDecision;
  if (!["ACCEPT", "REQUEST_CHANGES", "REJECT"].includes(decision)) return { message: "Choose a decision." };
  const scorecard = readScorecard(formData, s.criteria);
  const feedback = str(formData, "feedback").trim();
  const errors = validateReview(decision, scorecard.map((r) => r.result), feedback, s.criteria.length, bool(formData, "acceptUnmet"), s.criteria.map((c) => c.required));
  if (Object.keys(errors).length) return { fieldErrors: errors, message: Object.values(errors)[0], values: typedValues(formData) };

  const notes = await db.$transaction(async (tx): Promise<NotifyInput[]> => {
    let current = s;
    if (s.status !== "UNDER_REVIEW") {
      await transition(tx, s, "UNDER_REVIEW", user.id, null);
      current = { ...s, status: "UNDER_REVIEW" };
    }
    await saveScorecard(tx, s.version.id, scorecard);
    if (decision === "ACCEPT") return acceptInTx(tx, current, user.id, feedback);

    await tx.review.create({ data: { solutionId: s.id, versionId: s.version.id, reviewerId: user.id, decision, feedback } });
    const to = decision === "REJECT" ? "REJECTED" : "CHANGES_REQUESTED";
    await transition(tx, current, to, user.id, feedback);
    await tx.problemActivity.create({
      data: { problemId: s.problem.id, actorId: user.id, type: decision === "REJECT" ? "SOLUTION_REJECTED" : "CHANGES_REQUESTED", data: { solutionId: s.id } },
    });
    await refreshReviewState(tx, s.problem.id);
    return [
      decision === "REJECT"
        ? {
            userId: s.solverId,
            type: "solution.rejected",
            title: `Your solution to “${s.problem.title}” was not accepted`,
            body: "the creator rejected your solution with feedback. If you think the decision is wrong, you can appeal once within 7 days.",
            url: `/solutions/${s.id}`,
            email: true,
          }
        : {
            userId: s.solverId,
            type: "solution.changes_requested",
            title: `Changes requested on your solution`,
            body: `the creator of “${s.problem.title}” asked for changes. Open your solution and create a revision.`,
            url: `/solutions/${s.id}`,
            email: true,
          },
    ];
  });

  after(() => notify(notes));
  refresh(s.id, s.problem.id);
  return { ok: true, message: decision === "ACCEPT" ? "Accepted — the problem is resolved." : decision === "REJECT" ? "Rejected with feedback." : "Changes requested." };
}

/** Honorable mention (D.6): for any submitted, non-accepted solution, at any time. Awards +25 once. */
export async function honorableMentionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const s = await loadForCreator(str(formData, "solutionId"), user.id);
  if (!s || !s.firstSubmittedAt || s.status === "ACCEPTED" || s.status === "WITHDRAWN") return { message: "This solution can't get an honorable mention." };
  const give = str(formData, "give") === "1";
  const note = str(formData, "note").trim().slice(0, REVIEW_LIMITS.honorableNote) || null;
  await db.$transaction(async (tx) => {
    await tx.solution.update({ where: { id: s.id }, data: { honorableMention: give, honorableNote: give ? note : null } });
    if (give) {
      await awardReputation(tx, [{ userId: s.solverId, amount: 25, reason: "HONORABLE_MENTION", sourceType: "Solution", sourceId: s.id }]);
    }
  });
  if (give) {
    after(() =>
      notify({
        userId: s.solverId,
        type: "solution.honorable_mention",
        title: "Your solution received an honorable mention",
        body: `the creator of “${s.problem.title}” gave your solution an honorable mention${note ? `: “${note}”` : "."}`,
        url: `/solutions/${s.id}`,
        email: true,
      }),
    );
  }
  refresh(s.id, s.problem.id);
  return { ok: true, message: give ? "Honorable mention given." : "Honorable mention removed." };
}

// ── Appeals (D.10) ─────────────────────────────────────────────

export async function appealAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user?.emailVerified) return { message: "Sign in with a verified account." };
  const s = await db.solution.findFirst({
    where: { id: str(formData, "solutionId"), solverId: user.id, status: "REJECTED" },
    select: { id: true, status: true, problemId: true, appeal: { select: { id: true } }, problem: { select: { creatorId: true, title: true } } },
  });
  if (!s) return { message: "This solution can't be appealed." };
  const rejected = await db.solutionStatusEvent.findFirst({ where: { solutionId: s.id, to: "REJECTED" }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (!rejected || !canAppeal(rejected.createdAt, Boolean(s.appeal))) return { message: "Appeals are possible once, within 7 days of a rejection." };
  const reason = str(formData, "reason").trim();
  if (reason.length < REVIEW_LIMITS.appealReason) return { fieldErrors: { reason: `Explain your appeal in at least ${REVIEW_LIMITS.appealReason} characters.` } };

  await db.$transaction(async (tx) => {
    await transition(tx, s, "APPEALED", user.id, reason);
    await tx.appeal.create({ data: { solutionId: s.id, reason: reason.slice(0, 3000), dueAt: new Date(Date.now() + APPEAL_RESPONSE_DAYS * 24 * 3600 * 1000) } });
    await tx.problemActivity.create({ data: { problemId: s.problemId, actorId: user.id, type: "APPEAL_OPENED", data: { solutionId: s.id } } });
    await refreshReviewState(tx, s.problemId);
  });
  after(() =>
    notify({
      userId: s.problem.creatorId,
      type: "appeal.opened",
      title: `A rejection on “${s.problem.title}” was appealed`,
      body: "a solver appealed your rejection. Please respond within 7 days: uphold it, ask for changes, or accept the solution.",
      url: `/solutions/${s.id}`,
      email: true,
    }),
  );
  refresh(s.id, s.problemId);
  return { ok: true, message: "Appeal sent. The creator has 7 days to respond." };
}

export async function respondAppealAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const s = await loadForCreator(str(formData, "solutionId"), user.id);
  const appeal = s ? await db.appeal.findUnique({ where: { solutionId: s.id } }) : null;
  if (!s || s.status !== "APPEALED" || !appeal || appeal.status !== "OPEN") return { message: "There is no open appeal on this solution." };
  const outcome = str(formData, "outcome");
  const response = str(formData, "response").trim();
  if (response.length < REVIEW_LIMITS.appealResponse) return { fieldErrors: { response: "Explain your decision to the solver." } };
  if (outcome === "accept") {
    if (!ACCEPTING_STATUSES.includes(s.problem.status)) return { message: "This problem is already finished." };
    // The rejected scorecard still stands, so reversing to "accepted" is held to the same rule.
    const scored = await db.criterionAssessment.findMany({
      where: { versionId: s.version.id, by: "CREATOR" },
      select: { criterionId: true, criterionText: true, result: true },
    });
    const results = s.criteria.map((c) => scored.find((a) => scores(a, c))?.result ?? null);
    const errors = unmetAcceptanceErrors(results, response, bool(formData, "acceptUnmet"), s.criteria.map((c) => c.required));
    if (Object.keys(errors).length) {
      return { fieldErrors: { ...errors, response: errors.feedback ?? "" }, message: errors.acceptUnmet ?? errors.feedback, values: typedValues(formData) };
    }
  }

  const notes = await db.$transaction(async (tx): Promise<NotifyInput[]> => {
    const status = outcome === "accept" ? "REVERSED_TO_ACCEPTED" : outcome === "changes" ? "REVERSED_TO_CHANGES" : "UPHELD";
    await tx.appeal.update({ where: { id: appeal.id }, data: { status, response: response.slice(0, 3000), respondedAt: new Date() } });
    await tx.problemActivity.create({ data: { problemId: s.problem.id, actorId: user.id, type: "APPEAL_DECIDED", data: { solutionId: s.id, outcome: status } } });
    if (outcome === "accept") return acceptInTx(tx, s, user.id, response);
    await transition(tx, s, outcome === "changes" ? "CHANGES_REQUESTED" : "REJECTED", user.id, response);
    await refreshReviewState(tx, s.problem.id);
    return [
      {
        userId: s.solverId,
        type: "appeal.decided",
        title: outcome === "changes" ? "Your appeal: changes requested" : "Your appeal was not upheld",
        body: outcome === "changes" ? "the creator reconsidered and asked for changes instead. Create a revision to continue." : `the creator kept the rejection: “${response}”`,
        url: `/solutions/${s.id}`,
        email: true,
      },
    ];
  });
  after(() => notify(notes));
  refresh(s.id, s.problem.id);
  return { ok: true, message: "Response recorded." };
}

// ── Close / reopen (D.11, E.1) ─────────────────────────────────

export async function closeProblemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const problem = await db.problem.findFirst({ where: { id: str(formData, "problemId"), creatorId: user.id }, select: { id: true, status: true, title: true } });
  if (!problem || !ACCEPTING_STATUSES.includes(problem.status)) return { message: "Only active problems can be closed." };
  const reason = str(formData, "reason") as CloseReason;
  if (!(reason in CLOSE_REASONS)) return { fieldErrors: { reason: "Choose a reason." } };
  const note = str(formData, "note").trim().slice(0, REVIEW_LIMITS.closeNote) || null;
  if (reason === "OTHER" && (!note || note.length < 10)) return { fieldErrors: { note: "Explain the reason in a sentence." } };

  const affected = await db.$transaction(async (tx) => {
    const pending = await tx.solution.findMany({ where: { problemId: problem.id, status: { in: PENDING_STATUSES }, removedAt: null }, select: { id: true, status: true, solverId: true } });
    for (const p of pending) await transition(tx, p, "NOT_SELECTED", user.id, `The problem was closed: ${CLOSE_REASONS[reason]}.`);
    await tx.appeal.updateMany({ where: { solutionId: { in: pending.map((p) => p.id) }, status: "OPEN" }, data: { status: "UNANSWERED" } });
    const now = new Date();
    await tx.problem.update({ where: { id: problem.id }, data: { status: "CLOSED", closedAt: now, closeReason: reason, closeNote: note, lastActivityAt: now } });
    await tx.problemActivity.create({ data: { problemId: problem.id, actorId: user.id, type: "PROBLEM_CLOSED", data: { reason: CLOSE_REASONS[reason] } } });
    await refreshSolutionCount(tx, problem.id);
    return pending;
  });
  after(() =>
    notify(
      affected.map((p) => ({
        userId: p.solverId,
        type: "problem.closed",
        title: `“${problem.title}” was closed`,
        body: `the creator closed the problem (${CLOSE_REASONS[reason]}). Your solution is marked “Not selected”; you keep all rights and can publish it if you like.`,
        url: `/solutions/${p.id}`,
        email: true,
      })),
    ),
  );
  revalidatePath(`/problems/${problem.id}`);
  revalidatePath("/my-problems");
  return { ok: true, message: "Problem closed." };
}

/** E.1: a closed problem can be reopened by its creator. Solutions already decided stay decided. */
export async function reopenProblemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const problem = await db.problem.findFirst({ where: { id: str(formData, "problemId"), creatorId: user.id, status: "CLOSED" }, select: { id: true } });
  if (!problem) return { message: "Only closed problems can be reopened." };
  await db.$transaction(async (tx) => {
    const workers = await tx.workspaceParticipant.count({ where: { problemId: problem.id, kind: "WORKING", leftAt: null, lastActivityAt: { gte: inactiveCutoff() } } });
    await tx.problem.update({ where: { id: problem.id }, data: { status: workers ? "IN_PROGRESS" : "OPEN", closedAt: null, closeReason: null, closeNote: null, lastActivityAt: new Date() } });
    await tx.problemActivity.create({ data: { problemId: problem.id, actorId: user.id, type: "PROBLEM_REOPENED" } });
  });
  revalidatePath(`/problems/${problem.id}`);
  return { ok: true, message: "Problem reopened." };
}

// ── Publish (D.8.6, C16) ───────────────────────────────────────

/** After resolution or closing, a solver may publish an accepted or not-selected solution. +10 once. */
export async function publishSolutionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const s = await db.solution.findFirst({
    where: { id: str(formData, "solutionId"), solverId: user.id, status: { in: ["ACCEPTED", "NOT_SELECTED"] }, removedAt: null, problem: { status: { in: ["RESOLVED", "CLOSED"] } } },
    select: { id: true, problemId: true, isPublished: true, publishedAt: true },
  });
  if (!s) return { message: "This solution can't be published." };
  const publish = str(formData, "publish") === "1";
  await db.$transaction(async (tx) => {
    await tx.solution.update({ where: { id: s.id }, data: { isPublished: publish, publishedAt: publish ? (s.publishedAt ?? new Date()) : s.publishedAt } });
    if (publish && !s.publishedAt) {
      await awardReputation(tx, [{ userId: user.id, amount: 10, reason: "SOLUTION_PUBLISHED", sourceType: "Solution", sourceId: s.id }]);
    }
  });
  refresh(s.id, s.problemId);
  return { ok: true, message: publish ? "Published — anyone can now read your solution." : "Unpublished." };
}

/** D.9: the creator reactivates a stale problem with one click (STALE → under review again). */
export async function reactivateProblemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const problem = await db.problem.findFirst({ where: { id: str(formData, "problemId"), creatorId: user.id, status: "STALE" }, select: { id: true } });
  if (!problem) return { message: "Only stale problems can be reactivated." };
  await db.$transaction(async (tx) => {
    await tx.problem.update({ where: { id: problem.id }, data: { status: "UNDER_REVIEW", staleAt: null, lastActivityAt: new Date() } });
    await tx.problemActivity.create({ data: { problemId: problem.id, actorId: user.id, type: "PROBLEM_REACTIVATED" } });
    await refreshReviewState(tx, problem.id);
  });
  revalidatePath(`/problems/${problem.id}`);
  return { ok: true, message: "Reactivated — please review the waiting solutions." };
}
