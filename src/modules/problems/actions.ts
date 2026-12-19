"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { bool, str, strings } from "@/lib/form-data";
import { recordAudit } from "@/modules/audit/service";
import { getCurrentUser, requireUser, requireVerifiedUser } from "@/modules/auth/dal";
import { toFieldErrors, type FormState } from "@/modules/auth/schemas";
import { problemsPerDay, recomputeTrustLevel } from "@/modules/auth/trust";
import { sendEmail } from "@/modules/email/mailer";
import { problemApprovedEmail, problemReturnedEmail } from "@/modules/email/templates";
import { deleteObject } from "@/modules/files/storage";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { notifyRequirementsChanged } from "@/modules/workspace/notify";
import { notify } from "@/modules/notifications/notify";
import { awardReputation } from "@/modules/reputation/service";
import { LIMITS, MODERATION_PLACEHOLDER, requiresAuthorization, type WizardStep } from "./constants";
import { zipCriteria } from "./criteria";
import { evaluateProblem } from "./quality";
import { QUICK_CRITERION, QUICK_OUTCOME, quickSummary } from "./quick";
import {
  changeSummarySchema,
  linkResourceSchema,
  moderationReturnSchema,
  stepDescribeSchema,
  stepDetailsSchema,
  stepOutcomeSchema,
  stepTypeSchema,
} from "./schemas";
import {
  changedFields,
  evaluate,
  getOwnedProblem,
  getTemplateForDomain,
  goLive,
  isActive,
  needsModeration,
  problemEditInclude,
  saveCriteria,
  snapshotOf,
  taxonomyExists,
  templateFieldsOf,
  toDraft,
  type EditableProblem,
} from "./service";
import { parseTemplateFields, validateTemplateValues } from "./template-fields";

const editUrl = (id: string, step: number) => `/problems/${id}/edit?step=${step}`;

function revalidateProblem(id: string) {
  revalidatePath(`/problems/${id}`);
  revalidatePath(`/problems/${id}/edit`);
  revalidatePath("/my-problems");
}

/** Template values arrive as `t.<key>` form fields (multiselects repeat the key). */
function templateInput(formData: FormData): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  for (const key of new Set([...formData.keys()].filter((k) => k.startsWith("t.")))) {
    const values = strings(formData, key);
    out[key.slice(2)] = values.length > 1 ? values : (values[0] ?? "");
  }
  return out;
}

function parseType(formData: FormData) {
  return stepTypeSchema.safeParse({
    categoryId: str(formData, "categoryId"),
    domainId: str(formData, "domainId"),
    technologyIds: strings(formData, "technologyIds"),
  });
}

function parseDescribe(formData: FormData) {
  return stepDescribeSchema.safeParse({
    title: str(formData, "title"),
    summary: str(formData, "summary"),
    description: str(formData, "description"),
    currentBehavior: str(formData, "currentBehavior"),
    expectedBehavior: str(formData, "expectedBehavior"),
    attempted: str(formData, "attempted"),
    constraints: str(formData, "constraints"),
    difficulty: str(formData, "difficulty"),
    estimatedEffort: str(formData, "estimatedEffort"),
  });
}

function parseDetails(formData: FormData) {
  return stepDetailsSchema.safeParse({
    authorizationStatement: str(formData, "authorizationStatement"),
    authorizationConfirmed: bool(formData, "authorizationConfirmed"),
  });
}

function parseOutcome(formData: FormData) {
  return stepOutcomeSchema.safeParse({
    expectedOutcome: str(formData, "expectedOutcome"),
    criteria: zipCriteria(strings(formData, "criteria"), strings(formData, "criterionId"), strings(formData, "criterionRequired")),
    reviewWithinDays: str(formData, "reviewWithinDays"),
    helpLevel: str(formData, "helpLevel"),
    deadline: str(formData, "deadline"),
  });
}

// ── Step 1 for a new problem: creates the draft ───────────────

export async function createProblemDraftAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerifiedUser("/problems/new");
  const parsed = parseType(formData);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  if (!(await taxonomyExists(parsed.data))) {
    return { message: "Some selections are no longer available. Refresh the page and try again." };
  }
  const limit = await consumeRateLimit(`problem-draft:${user.id}`, 20, 24 * 3600);
  if (!limit.ok) return { message: `You've started many drafts today. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };

  const template = await getTemplateForDomain(parsed.data.domainId);
  const problem = await db.problem.create({
    data: {
      creatorId: user.id,
      categoryId: parsed.data.categoryId,
      domainId: parsed.data.domainId,
      templateId: template?.id ?? null,
      templateVersion: template?.version ?? null,
      technologies: { create: parsed.data.technologyIds.map((technologyId) => ({ technologyId })) },
    },
    select: { id: true },
  });
  revalidatePath("/my-problems");
  redirect(editUrl(problem.id, 2));
}

// ── Steps 1–4 of a draft ──────────────────────────────────────

/**
 * Saves one wizard step of a DRAFT. `intent`: "next" / "back" save and move, "save" saves
 * and stays, "autosave" saves silently (called by the editor while typing).
 */
export async function saveProblemStepAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerifiedUser();
  const problemId = str(formData, "problemId");
  const step = Number(str(formData, "step")) as WizardStep;
  const intent = str(formData, "intent") || "save";

  const problem = await getOwnedProblem(problemId, user.id);
  if (!problem) return { message: "This problem doesn't exist or isn't yours." };
  if (problem.status !== "DRAFT") return { message: "Only drafts can be edited step by step." };

  const result = await saveStep(problem, step, formData);
  if (result) return result;

  // Autosave runs while the creator types: don't trigger a page refresh for it.
  if (intent !== "autosave") revalidateProblem(problem.id);
  if (intent === "next") redirect(editUrl(problem.id, Math.min(step + 1, 5)));
  if (intent === "back") redirect(editUrl(problem.id, Math.max(step - 1, 1)));
  return { ok: true, message: intent === "autosave" ? undefined : "Draft saved." };
}

/** Returns an error state, or null when saved. */
async function saveStep(problem: EditableProblem, step: WizardStep, formData: FormData): Promise<FormState | null> {
  if (step === 1) {
    const parsed = parseType(formData);
    if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
    if (!(await taxonomyExists(parsed.data))) return { message: "Some selections are no longer available. Refresh and try again." };

    const data: Prisma.ProblemUncheckedUpdateInput = {
      categoryId: parsed.data.categoryId,
      domainId: parsed.data.domainId,
    };
    if (parsed.data.domainId !== problem.domainId) {
      // New domain → new template. Keep only the values the new template still has.
      const template = await getTemplateForDomain(parsed.data.domainId);
      const fields = template ? parseTemplateFields(template.fields) : [];
      const old = (problem.templateData ?? {}) as Record<string, unknown>;
      data.templateId = template?.id ?? null;
      data.templateVersion = template?.version ?? null;
      data.templateData = Object.fromEntries(fields.filter((f) => f.key in old).map((f) => [f.key, old[f.key]])) as Prisma.InputJsonValue;
    }
    await db.$transaction([
      db.problem.update({ where: { id: problem.id }, data }),
      db.problemTechnology.deleteMany({ where: { problemId: problem.id } }),
      db.problemTechnology.createMany({ data: parsed.data.technologyIds.map((technologyId) => ({ problemId: problem.id, technologyId })) }),
    ]);
    return null;
  }

  if (step === 2) {
    const parsed = parseDescribe(formData);
    if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
    await db.problem.update({ where: { id: problem.id }, data: parsed.data });
    return null;
  }

  if (step === 3) {
    const parsed = parseDetails(formData);
    if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
    const { values, errors } = validateTemplateValues(templateFieldsOf(problem), templateInput(formData), { requireAll: false });
    if (Object.keys(errors).length) {
      return { fieldErrors: Object.fromEntries(Object.entries(errors).map(([k, v]) => [`t.${k}`, v])) };
    }
    const needsAuth = requiresAuthorization(problem.category.slug, problem.domain.slug);
    await db.problem.update({
      where: { id: problem.id },
      data: {
        templateData: values,
        templateVersion: problem.template?.version ?? null,
        authorizationStatement: needsAuth ? parsed.data.authorizationStatement : null,
        authorizationConfirmedAt: needsAuth && parsed.data.authorizationConfirmed ? (problem.authorizationConfirmedAt ?? new Date()) : null,
      },
    });
    return null;
  }

  if (step === 4) {
    const parsed = parseOutcome(formData);
    if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
    const { criteria, deadline, ...rest } = parsed.data;
    await db.$transaction(async (tx) => {
      await tx.problem.update({ where: { id: problem.id }, data: { ...rest, deadlineAt: deadline } });
      await saveCriteria(tx, problem.id, criteria);
    });
    return null;
  }

  return { message: "Unknown step." };
}

// ── Publish (Blueprint D.2 step 5, C10) ───────────────────────

export async function publishProblemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerifiedUser();
  const problem = await getOwnedProblem(str(formData, "problemId"), user.id);
  if (!problem) return { message: "This problem doesn't exist or isn't yours." };
  if (problem.status !== "DRAFT") return { message: "This problem has already been submitted." };
  if (!bool(formData, "confirmGuidelines")) {
    return { fieldErrors: { confirmGuidelines: "Confirm the content guidelines and solution license terms." } };
  }

  return publish(problem, user);
}

/** Runs the checklist and limits, then publishes a draft (or queues it for a first-time poster). */
async function publish(problem: EditableProblem, user: { id: string; role: string }): Promise<FormState> {
  const trustLevel = await recomputeTrustLevel(user.id);
  const report = evaluate(problem, trustLevel);
  if (!report.canPublish) return { message: "Some required items are still missing. Check the list above." };

  const limit = await consumeRateLimit(`problem-publish:${user.id}`, problemsPerDay(trustLevel), 24 * 3600);
  if (!limit.ok) {
    return { message: `You've reached today's limit for new problems. You can publish again ${formatRetryAfter(limit.retryAfterSeconds)}.` };
  }

  const moderate = await needsModeration(user.id, user.role);
  await db.$transaction(async (tx) => {
    // Claim the draft first so a double submit can't publish twice.
    const claimed = await tx.problem.updateMany({
      where: { id: problem.id, status: "DRAFT" },
      data: moderate ? { status: "PENDING_REVIEW", submittedForReviewAt: new Date(), moderationNote: null } : { status: "OPEN" },
    });
    if (claimed.count !== 1) throw new Error("Problem is no longer a draft.");
    if (moderate) {
      await recordAudit({ actorId: user.id, action: "problems.problem.submit_review", targetType: "Problem", targetId: problem.id }, tx);
    } else {
      await goLive(tx, problem, user.id);
    }
  });

  revalidateProblem(problem.id);
  revalidatePath("/moderation");
  redirect(`/problems/${problem.id}?${moderate ? "submitted" : "published"}=1`);
}

/** Pull a problem back out of the moderation queue to keep editing it. */
export async function withdrawFromReviewAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const problemId = str(formData, "problemId");
  const updated = await db.problem.updateMany({
    where: { id: problemId, creatorId: user.id, status: "PENDING_REVIEW" },
    data: { status: "DRAFT", submittedForReviewAt: null },
  });
  if (updated.count) await recordAudit({ actorId: user.id, action: "problems.problem.withdraw_review", targetType: "Problem", targetId: problemId });
  revalidateProblem(problemId);
  revalidatePath("/moderation");
  redirect(editUrl(problemId, 5));
}

/** Delete a draft that was never public. Public problems are closed, never deleted (Phase 6). */
export async function deleteDraftAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const problem = await getOwnedProblem(str(formData, "problemId"), user.id);
  if (!problem || problem.status !== "DRAFT" || problem.publishedAt) redirect("/my-problems");

  const files = problem.resources.flatMap((r) => (r.file ? [r.file.id] : []));
  const keys = files.length
    ? (await db.fileObject.findMany({ where: { id: { in: files } }, select: { key: true } })).map((f) => f.key)
    : [];
  await db.$transaction([
    db.problem.delete({ where: { id: problem.id } }),
    db.fileObject.deleteMany({ where: { id: { in: files } } }),
  ]);
  await Promise.allSettled(keys.map((key) => deleteObject(key)));
  revalidatePath("/my-problems");
  redirect("/my-problems?deleted=1");
}

// ── Quick problem: one form, published straight away ─────────

export async function createQuickProblemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerifiedUser("/problems/new/quick");
  if (!bool(formData, "confirmGuidelines")) {
    return { fieldErrors: { confirmGuidelines: "Confirm the content guidelines and solution license terms." } };
  }
  const type = parseType(formData);
  if (!type.success) return { fieldErrors: toFieldErrors(type.error) };
  if (!(await taxonomyExists(type.data))) return { message: "Some selections are no longer available. Refresh the page and try again." };

  const codeUrl = str(formData, "codeUrl").trim();
  const link = codeUrl ? linkResourceSchema.safeParse({ kind: "CODE", label: "Code", url: codeUrl }) : null;
  if (link && !link.success) return { fieldErrors: { codeUrl: link.error.issues[0].message } };

  const describe = stepDescribeSchema.safeParse({
    title: str(formData, "title"),
    summary: quickSummary(str(formData, "description")),
    description: str(formData, "description"),
    currentBehavior: str(formData, "currentBehavior"),
    expectedBehavior: "",
    attempted: str(formData, "attempted"),
    constraints: "",
    difficulty: "",
    estimatedEffort: str(formData, "estimatedEffort"),
  });
  if (!describe.success) return { fieldErrors: toFieldErrors(describe.error) };

  const [category, domain] = await Promise.all([
    db.category.findUniqueOrThrow({ where: { id: type.data.categoryId }, select: { slug: true } }),
    db.domain.findUniqueOrThrow({ where: { id: type.data.domainId }, select: { slug: true } }),
  ]);
  if (requiresAuthorization(category.slug, domain.slug)) {
    return { message: "Security problems need an authorization statement. Please use the full form." };
  }

  const draft = {
    ...describe.data,
    isQuick: true,
    expectedOutcome: QUICK_OUTCOME,
    helpLevel: "EXPLANATION" as const,
  };
  // Check before saving anything, so an incomplete post doesn't leave stray drafts behind.
  const report = evaluateProblem(
    { ...draft, templateData: {}, authorizationStatement: null, authorizationConfirmedAt: null, deadlineAt: null, criteria: [QUICK_CRITERION], technologyCount: type.data.technologyIds.length, resourceCount: link ? 1 : 0 },
    { templateFields: [], needsAuthorization: false, trustLevel: user.trustLevel },
  );
  const missing = report.items.filter((i) => i.level === "required" && !i.ok);
  if (missing.length) return { message: `Still required: ${missing.map((i) => i.label.toLowerCase()).join("; ")}.` };

  const limit = await consumeRateLimit(`problem-draft:${user.id}`, 20, 24 * 3600);
  if (!limit.ok) return { message: `You've started many drafts today. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };

  const template = await getTemplateForDomain(type.data.domainId);
  const { id } = await db.problem.create({
    data: {
      ...draft,
      creatorId: user.id,
      categoryId: type.data.categoryId,
      domainId: type.data.domainId,
      templateId: template?.id ?? null,
      templateVersion: template?.version ?? null,
      technologies: { create: type.data.technologyIds.map((technologyId) => ({ technologyId })) },
      criteria: { create: [{ order: 0, text: QUICK_CRITERION }] },
      resources: link ? { create: [{ ...link.data, order: 0 }] } : undefined,
    },
    select: { id: true },
  });
  const problem = await getOwnedProblem(id, user.id);
  if (!problem) return { message: "Something went wrong. Please try again." };
  const result = await publish(problem, user);
  // publish() redirects on success; reaching here means it was refused, and the draft is kept.
  return { ...result, message: `${result.message} Your draft was saved under My Problems.` };
}

// ── Editing a public problem (v1 §6.5, Blueprint E.3) ─────────

export async function updateLiveProblemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerifiedUser();
  const problem = await getOwnedProblem(str(formData, "problemId"), user.id);
  if (!problem) return { message: "This problem doesn't exist or isn't yours." };
  if (!isActive(problem.status)) return { message: "Only open problems can be edited." };

  const technologyIds = [...new Set(strings(formData, "technologyIds"))];
  const describe = parseDescribe(formData);
  const details = parseDetails(formData);
  const outcome = parseOutcome(formData);
  const fieldErrors = {
    ...(describe.success ? {} : toFieldErrors(describe.error)),
    ...(details.success ? {} : toFieldErrors(details.error)),
    ...(outcome.success ? {} : toFieldErrors(outcome.error)),
  };
  if (technologyIds.length > LIMITS.technologies.max) fieldErrors.technologyIds = `Choose at most ${LIMITS.technologies.max} technologies.`;
  const fields = templateFieldsOf(problem);
  const stillQuick = problem.isQuick && outcome.success && outcome.data.helpLevel === "EXPLANATION";
  const template = validateTemplateValues(fields, templateInput(formData), { requireAll: !stillQuick });
  for (const [k, v] of Object.entries(template.errors)) fieldErrors[`t.${k}`] = v;
  if (!describe.success || !details.success || !outcome.success || Object.keys(fieldErrors).length) {
    return { fieldErrors, message: "Please fix the highlighted fields." };
  }
  if (!(await taxonomyExists({ categoryId: problem.categoryId, domainId: problem.domainId, technologyIds }))) {
    return { message: "Some technologies are no longer available. Refresh and try again." };
  }

  const needsAuth = requiresAuthorization(problem.category.slug, problem.domain.slug);
  const { criteria, deadline, ...outcomeRest } = outcome.data;
  const next: EditableProblem = {
    ...problem,
    ...describe.data,
    ...outcomeRest,
    deadlineAt: deadline,
    templateData: template.values,
    authorizationStatement: needsAuth ? details.data.authorizationStatement : null,
    authorizationConfirmedAt: needsAuth && details.data.authorizationConfirmed ? (problem.authorizationConfirmedAt ?? new Date()) : null,
    technologies: technologyIds.map((technologyId) => ({ technologyId })),
    criteria,
  };

  const trustLevel = await recomputeTrustLevel(user.id);
  const report = evaluateProblem(toDraft(next), { templateFields: fields, needsAuthorization: needsAuth, trustLevel });
  // A deadline already in the past may stay as it was; only a newly set one must be in the future.
  const blocking = report.items.filter(
    (i) => i.level === "required" && !i.ok && !(i.id === "deadline" && deadline?.getTime() === problem.deadlineAt?.getTime()),
  );
  if (blocking.length) return { message: `Still required: ${blocking.map((i) => i.label.toLowerCase()).join("; ")}.` };

  const changes = changedFields(snapshotOf(problem), snapshotOf(next));
  if (!changes.length) {
    // The review promise isn't a requirement: changing only that needs no new revision.
    if (outcomeRest.reviewWithinDays === problem.reviewWithinDays) return { message: "Nothing changed." };
    await db.problem.update({ where: { id: problem.id }, data: { reviewWithinDays: outcomeRest.reviewWithinDays } });
    revalidateProblem(problem.id);
    redirect(`/problems/${problem.id}`);
  }
  const summary = changeSummarySchema.safeParse(str(formData, "changeSummary"));
  if (!summary.success) return { fieldErrors: { changeSummary: summary.error.issues[0].message } };

  const number = problem.currentRevision + 1;
  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.problem.update({
      where: { id: problem.id },
      data: {
        ...describe.data,
        ...outcomeRest,
        deadlineAt: deadline,
        templateData: template.values,
        authorizationStatement: next.authorizationStatement,
        authorizationConfirmedAt: next.authorizationConfirmedAt,
        currentRevision: number,
        revisedAt: now,
        lastActivityAt: now,
      },
    });
    await tx.problemTechnology.deleteMany({ where: { problemId: problem.id } });
    await tx.problemTechnology.createMany({ data: technologyIds.map((technologyId) => ({ problemId: problem.id, technologyId })) });
    await saveCriteria(tx, problem.id, criteria);
    await tx.problemRevision.create({
      data: { problemId: problem.id, number, authorId: user.id, changeSummary: summary.data, snapshot: snapshotOf(next) as Prisma.InputJsonValue },
    });
    await tx.problemActivity.create({
      data: { problemId: problem.id, actorId: user.id, type: "PROBLEM_UPDATED", data: { revision: number, summary: summary.data, fields: changes }, createdAt: now },
    });
  });
  // Tell people following the problem what changed (Blueprint D.4), after the response is sent.
  after(() => notifyRequirementsChanged(problem.id, number, summary.data, user.id));
  revalidateProblem(problem.id);
  redirect(`/problems/${problem.id}?updated=${number}`);
}

// ── Moderation queue (Blueprint C10) ──────────────────────────

export async function moderateProblemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const moderator = await getCurrentUser();
  if (!moderator || (moderator.role !== "MODERATOR" && moderator.role !== "ADMIN")) {
    return { message: "Only moderators can review problems." };
  }
  const problemId = str(formData, "problemId");
  const decision = str(formData, "decision");
  const problem = await db.problem.findUnique({
    where: { id: problemId },
    include: { ...problemEditInclude, creator: { select: { id: true, email: true, profile: { select: { displayName: true } } } } },
  });
  if (!problem || problem.status !== "PENDING_REVIEW") return { message: "This problem is no longer waiting for review." };
  if (problem.creatorId === moderator.id) return { message: "You can't review your own problem." };

  const name = problem.creator.profile?.displayName ?? "there";
  const url = `${env.NEXT_PUBLIC_APP_URL}/problems/${problem.id}`;

  if (decision === "approve") {
    await db.$transaction(async (tx) => {
      const claimed = await tx.problem.updateMany({ where: { id: problem.id, status: "PENDING_REVIEW" }, data: { submittedForReviewAt: null } });
      if (claimed.count !== 1) throw new Error("Already reviewed.");
      await goLive(tx, problem, moderator.id);
      await tx.problemModeration.create({ data: { problemId: problem.id, moderatorId: moderator.id, decision: "APPROVED" } });
      await recordAudit({ actorId: moderator.id, action: "moderation.problem.approve", targetType: "Problem", targetId: problem.id }, tx);
    });
    await db.$transaction((tx) =>
      awardReputation(tx, [{ userId: problem.creatorId, amount: 5, reason: "FIRST_PROBLEM_APPROVED", sourceType: "User", sourceId: problem.creatorId }]),
    );
    await recomputeTrustLevel(problem.creatorId);
    await sendEmail(problemApprovedEmail(problem.creator.email, name, problem.title, url)).catch(() => {});
    await notify({ userId: problem.creatorId, type: "problem.approved", title: "Your problem is live", body: `a moderator approved “${problem.title}”.`, url: `/problems/${problem.id}` });
  } else if (decision === "return") {
    const note = moderationReturnSchema.safeParse(str(formData, "note"));
    if (!note.success) return { fieldErrors: { note: note.error.issues[0].message } };
    if (note.data.includes(MODERATION_PLACEHOLDER)) {
      return { fieldErrors: { note: "Add specific suggestions for this problem." } };
    }
    await db.$transaction(async (tx) => {
      const claimed = await tx.problem.updateMany({
        where: { id: problem.id, status: "PENDING_REVIEW" },
        data: { status: "DRAFT", moderationNote: note.data, submittedForReviewAt: null },
      });
      if (claimed.count !== 1) throw new Error("Already reviewed.");
      await tx.problemModeration.create({ data: { problemId: problem.id, moderatorId: moderator.id, decision: "RETURNED", note: note.data } });
      await recordAudit({ actorId: moderator.id, action: "moderation.problem.return", targetType: "Problem", targetId: problem.id }, tx);
    });
    await sendEmail(problemReturnedEmail(problem.creator.email, name, problem.title, note.data, `${env.NEXT_PUBLIC_APP_URL}${editUrl(problem.id, 5)}`)).catch(() => {});
    await notify({ userId: problem.creatorId, type: "problem.returned", title: "A few changes before your problem goes live", body: `a moderator returned “${problem.title}” with suggestions.`, url: editUrl(problem.id, 5) });
  } else {
    return { message: "Choose approve or return." };
  }

  revalidateProblem(problem.id);
  revalidatePath("/moderation");
  redirect(`/moderation?done=${decision}`);
}

// ── Resources: links (files are uploaded through /api/problems/[id]/resources) ──

export async function addLinkResourceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireVerifiedUser();
  const problem = await getOwnedProblem(str(formData, "problemId"), user.id);
  if (!problem) return { message: "This problem doesn't exist or isn't yours." };
  if (problem.status !== "DRAFT" && !isActive(problem.status)) return { message: "Resources can't be changed right now." };
  if (problem.resources.length >= LIMITS.resources.max) return { message: `A problem can have at most ${LIMITS.resources.max} resources.` };

  const parsed = linkResourceSchema.safeParse({ kind: str(formData, "kind"), label: str(formData, "label"), url: str(formData, "url") });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values: { label: str(formData, "label"), url: str(formData, "url") } };
  const limit = await consumeRateLimit(`problem-resource:${user.id}`, 60, 3600);
  if (!limit.ok) return { message: `Too many changes. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };

  await db.problemResource.create({ data: { problemId: problem.id, ...parsed.data, order: problem.resources.length } });
  if (problem.status !== "DRAFT") await db.problem.update({ where: { id: problem.id }, data: { lastActivityAt: new Date() } });
  revalidateProblem(problem.id);
  return { ok: true, message: "Link added." };
}

export async function removeResourceAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const problem = await getOwnedProblem(str(formData, "problemId"), user.id);
  const resource = problem?.resources.find((r) => r.id === str(formData, "resourceId"));
  if (!problem || !resource || (problem.status !== "DRAFT" && !isActive(problem.status))) return;

  const file = resource.fileId ? await db.fileObject.findUnique({ where: { id: resource.fileId }, select: { key: true } }) : null;
  await db.$transaction([
    db.problemResource.delete({ where: { id: resource.id } }),
    ...(resource.fileId ? [db.fileObject.delete({ where: { id: resource.fileId } })] : []),
  ]);
  if (file) await deleteObject(file.key).catch(() => {});
  revalidateProblem(problem.id);
}
