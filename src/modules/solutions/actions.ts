"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { AiDisclosure, ArtifactFamily, CriterionResult } from "@/generated/prisma/enums";
import { fetchCodeSnapshot } from "@/modules/github/client";
import { parseCodeUrl } from "@/modules/github/rules";
import { db } from "@/lib/db";
import { bool, str, strings } from "@/lib/form-data";
import { getCurrentUser, requireVerifiedUser } from "@/modules/auth/dal";
import { TERMS_VERSION, toFieldErrors, type FormState } from "@/modules/auth/schemas";
import { deleteObject } from "@/modules/files/storage";
import { notify } from "@/modules/notifications/notify";
import { isHttpUrl } from "@/modules/problems/template-fields";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { refreshProblemCounters, touchParticipant } from "@/modules/workspace/service";
import { ACCEPTING_STATUSES, evaluateSolution, knownCriteria, SOLUTION_LIMITS as L } from "./rules";
import { getEditableVersion, lockSolution, refreshReviewState, refreshSolutionCount, transition, withEditableVersion, type EditableSolution } from "./service";

const editUrl = (id: string) => `/solutions/${id}/edit`;

function refresh(solutionId: string, problemId: string) {
  revalidatePath(`/solutions/${solutionId}`);
  revalidatePath(`/problems/${problemId}`);
  revalidatePath("/my-solutions");
}

/** Solutions per day by trust level (Blueprint E.8: 3 at level 1, 10 at level 2). */
const solutionsPerDay = (trust: number) => (trust >= 3 ? 30 : trust >= 2 ? 10 : 3);

const deadlinePassed = (deadlineAt: Date | null) => Boolean(deadlineAt && deadlineAt.getTime() < Date.now());

// ── Start ──────────────────────────────────────────────────────

/** Opens (or resumes) the viewer's solution for a problem. Starting also declares an attempt (D.4). */
export async function startSolutionAction(formData: FormData): Promise<void> {
  const problemId = str(formData, "problemId");
  const user = await requireVerifiedUser(`/problems/${problemId}`);
  const existing = await db.solution.findUnique({ where: { problemId_solverId: { problemId, solverId: user.id } }, select: { id: true, status: true } });
  if (existing) redirect(existing.status === "DRAFT" || existing.status === "CHANGES_REQUESTED" ? editUrl(existing.id) : `/solutions/${existing.id}`);

  const problem = await db.problem.findFirst({
    where: { id: problemId, visibility: "PUBLIC", status: { in: ACCEPTING_STATUSES } },
    select: { id: true, creatorId: true, deadlineAt: true },
  });
  if (!problem || problem.creatorId === user.id || deadlinePassed(problem.deadlineAt)) redirect(`/problems/${problemId}?tab=solutions`);

  const solution = await db.$transaction(async (tx) => {
    const created = await tx.solution.create({
      data: { problemId, solverId: user.id, versions: { create: { number: 1, licenseId: "MIT" } } },
      select: { id: true },
    });
    const participant = await tx.workspaceParticipant.findUnique({ where: { problemId_userId: { problemId, userId: user.id } } });
    if (!participant || participant.leftAt || participant.kind !== "WORKING") {
      const now = new Date();
      await tx.workspaceParticipant.upsert({
        where: { problemId_userId: { problemId, userId: user.id } },
        create: { problemId, userId: user.id, kind: "WORKING", startedAt: now },
        update: { kind: "WORKING", leftAt: null, startedAt: now, lastActivityAt: now },
      });
      await tx.problemActivity.create({ data: { problemId, actorId: user.id, type: "PARTICIPANT_STARTED" } });
    }
    await refreshProblemCounters(tx, problemId);
    return created;
  });
  revalidatePath(`/problems/${problemId}`);
  redirect(editUrl(solution.id));
}

// ── Save / submit ─────────────────────────────────────────────

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max.toLocaleString()} characters.`);
const draftSchema = z.object({
  title: text(L.title.max),
  summary: text(L.summary.max),
  explanation: text(L.explanation.max),
  instructions: text(L.instructions.max).transform((v) => v || null),
  noEvidenceReason: text(L.noEvidenceReason.max).transform((v) => v || null),
  changeNote: text(L.changeNote.max).transform((v) => v || null),
  aiDisclosure: z.enum(AiDisclosure).nullable(),
  licenseId: z.string().max(40).nullable(),
});

/** Self-check inputs: sc.<index> = MET|PARTIAL|NOT_MET, scn.<index> = note. */
function readSelfCheck(formData: FormData, criteria: { id: string; text: string; required: boolean }[]) {
  return criteria.map((c, i) => {
    const r = str(formData, `sc.${i}`);
    const result = (Object.values(CriterionResult) as string[]).includes(r) ? (r as CriterionResult) : null;
    const note = str(formData, `scn.${i}`).trim().slice(0, L.assessmentNote.max) || null;
    return { index: i, id: c.id, required: c.required, text: c.text, result, note };
  });
}

export async function saveSolutionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user?.emailVerified) return { message: "Sign in with a verified account." };
  const found = await getEditableVersion(str(formData, "solutionId"), user.id);
  if (!found) return { message: "This solution can't be edited right now." };
  const { solution, version } = found;
  const intent = str(formData, "intent") || "save";

  const parsed = draftSchema.safeParse({
    title: str(formData, "title"),
    summary: str(formData, "summary"),
    explanation: str(formData, "explanation"),
    instructions: str(formData, "instructions"),
    noEvidenceReason: str(formData, "noEvidenceReason"),
    changeNote: str(formData, "changeNote"),
    aiDisclosure: str(formData, "aiDisclosure") || null,
    licenseId: str(formData, "licenseId") || null,
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  if (parsed.data.licenseId && !(await db.license.findUnique({ where: { id: parsed.data.licenseId }, select: { id: true } }))) {
    return { fieldErrors: { licenseId: "Choose one of the listed licenses." } };
  }
  const confirmed = bool(formData, "confirmTerms");

  // The daily limit is counted outside the lock, and only for a first submission that looks complete.
  if (intent === "submit" && confirmed && solution.status === "DRAFT") {
    const selfCheck = readSelfCheck(formData, solution.problem.criteria).map((s) => s.result);
    if (submissionProblem({ solution, version }, parsed.data, selfCheck) === null) {
      const limit = await consumeRateLimit(`solution-submit:${user.id}`, solutionsPerDay(user.trustLevel), 24 * 3600);
      if (!limit.ok) return { message: `You've reached today's limit for new solutions. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };
    }
  }

  const outcome = await withEditableVersion(solution.id, user.id, async (tx, current) => {
    const selfCheck = readSelfCheck(formData, current.solution.problem.criteria);
    await tx.solutionVersion.update({ where: { id: current.version.id }, data: parsed.data });
    await tx.criterionAssessment.deleteMany({ where: { versionId: current.version.id, by: "SOLVER" } });
    await tx.criterionAssessment.createMany({
      data: selfCheck
        .filter((s) => s.result)
        .map((s) => ({ versionId: current.version.id, by: "SOLVER" as const, criterionIndex: s.index, criterionId: s.id, required: s.required, criterionText: s.text, result: s.result!, note: s.note })),
    });
    await touchParticipant(tx, current.solution.problemId, user.id); // a draft save keeps the attempt active (D.4)
    if (intent !== "submit") return { submitted: null };

    const refused = submissionProblem(current, parsed.data, selfCheck.map((s) => s.result));
    if (refused) return { refused };
    if (!confirmed) return { refused: { fieldErrors: { confirmTerms: "Confirm the license and submission terms." } } };
    await freeze(tx, current, user.id, parsed.data.changeNote);
    return { submitted: current };
  });

  if (!outcome) return { message: "This solution can't be edited right now." };
  if ("refused" in outcome) return outcome.refused!;
  if (!outcome.submitted) {
    if (intent !== "autosave") refresh(solution.id, solution.problemId);
    return { ok: true, message: intent === "autosave" ? undefined : "Draft saved." };
  }
  return announce(outcome.submitted, parsed.data);
}

/** Why this draft can't be submitted, or null when it can. */
function submissionProblem({ solution, version }: EditableSolution, data: z.infer<typeof draftSchema>, selfCheck: (CriterionResult | null)[]): FormState | null {
  const problem = solution.problem;
  if (!ACCEPTING_STATUSES.includes(problem.status)) return { message: "This problem no longer accepts solutions." };
  if (deadlinePassed(problem.deadlineAt)) return { message: "The deadline for this problem has passed." };
  const report = evaluateSolution(
    { ...data, versionNumber: version.number, artifacts: version.artifacts, selfCheck },
    { helpLevel: problem.helpLevel, criteriaCount: problem.criteria.length },
  );
  return report.canSubmit ? null : { message: "Some required items are missing — see the checklist." };
}

/** Freezes the version and moves the solution and problem forward. Runs under the solution lock. */
async function freeze(tx: Prisma.TransactionClient, { solution, version }: EditableSolution, userId: string, changeNote: string | null) {
  const problem = solution.problem;
  const first = solution.status === "DRAFT";
  const now = new Date();
  await tx.solutionVersion.update({
    where: { id: version.id },
    data: { submittedAt: now, problemRevision: problem.currentRevision, termsVersion: TERMS_VERSION },
  });
  await transition(tx, solution, first ? "SUBMITTED" : "REVISED", userId, first ? null : changeNote, {
    submittedVersion: version.number,
    lastSubmittedAt: now,
    ...(first ? { firstSubmittedAt: now } : {}),
  });
  // E.1: a submission puts an open or in-progress problem under review.
  await tx.problem.updateMany({ where: { id: problem.id, status: { in: ["OPEN", "IN_PROGRESS"] } }, data: { status: "UNDER_REVIEW" } });
  await tx.problemActivity.create({
    data: { problemId: problem.id, actorId: userId, type: first ? "SOLUTION_SUBMITTED" : "SOLUTION_REVISED", data: { solutionId: solution.id, version: version.number } },
  });
  await touchParticipant(tx, problem.id, userId);
  await refreshSolutionCount(tx, problem.id);
  await tx.problem.update({ where: { id: problem.id }, data: { lastActivityAt: now } });
}

/** After the submission is committed: tell the creator and open the solution. */
function announce({ solution, version }: EditableSolution, data: z.infer<typeof draftSchema>): never {
  const problem = solution.problem;
  const first = solution.status === "DRAFT";
  after(() =>
    notify({
      userId: problem.creatorId,
      type: first ? "solution.submitted" : "solution.revised",
      title: first ? `New solution for “${problem.title}”` : `Revised solution for “${problem.title}”`,
      body: first
        ? `a solution was submitted to your problem: “${data.title}”. Review it against your acceptance criteria.`
        : `a solver submitted version ${version.number} of “${data.title}”. Change note: ${data.changeNote ?? ""}`,
      url: `/solutions/${solution.id}`,
      email: true,
    }),
  );
  refresh(solution.id, problem.id);
  redirect(`/solutions/${solution.id}?submitted=1`);
}

// ── Artifacts (links and snippets; files go through /api/solutions/[id]/artifacts) ──

const artifactBase = z.object({
  family: z.enum(ArtifactFamily),
  label: z.string().trim().min(2, "Add a short label.").max(L.artifactLabel.max),
  isEvidence: z.boolean(),
});

export async function addArtifactAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user?.emailVerified) return { message: "Sign in with a verified account." };
  const found = await getEditableVersion(str(formData, "solutionId"), user.id);
  if (!found) return { message: "This solution can't be edited right now." };
  if (found.version.artifacts.length >= L.artifacts.max) return { message: `A version can have at most ${L.artifacts.max} artifacts.` };

  const source = str(formData, "source") === "SNIPPET" ? "SNIPPET" : "LINK";
  // Tying an artifact to a criterion makes it evidence.
  const criterionIds = knownCriteria(strings(formData, "criterionIds"), found.solution.problem.criteria);
  const base = artifactBase.safeParse({ family: str(formData, "family"), label: str(formData, "label"), isEvidence: bool(formData, "isEvidence") || criterionIds.length > 0 });
  const values = { label: str(formData, "label"), url: str(formData, "url"), snippet: str(formData, "snippet"), language: str(formData, "language") };
  if (!base.success) return { fieldErrors: toFieldErrors(base.error), values };

  let data: Prisma.SolutionArtifactUncheckedCreateInput;
  if (source === "LINK") {
    const url = values.url.trim();
    if (!isHttpUrl(url) || url.length > 1000) return { fieldErrors: { url: "Enter a full link starting with https://" }, values };
    data = { versionId: found.version.id, source, ...base.data, criterionIds, url };
    const code = parseCodeUrl(url);
    // Best effort: if GitHub can't be read, the link is still added, just without a commit.
    if (code && (await consumeRateLimit(`github-snapshot:${user.id}`, 20, 3600)).ok) {
      const found = await fetchCodeSnapshot(code);
      if (found) data = { ...data, commitSha: found.commitSha, githubSnapshot: found.snapshot };
    }
  } else {
    const snippet = values.snippet.replace(/\s+$/, "");
    if (snippet.trim().length < 2) return { fieldErrors: { snippet: "Paste the code." }, values };
    if (snippet.length > L.snippet.max) return { fieldErrors: { snippet: `Keep snippets under ${L.snippet.max.toLocaleString()} characters; upload larger files.` }, values };
    data = { versionId: found.version.id, source, ...base.data, criterionIds, snippet, language: values.language.trim().slice(0, 30) || null };
  }
  const limit = await consumeRateLimit(`artifact:${user.id}`, 120, 3600);
  if (!limit.ok) return { message: `Too many changes. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.`, values };

  const added = await withEditableVersion(found.solution.id, user.id, async (tx, { version }) => {
    if (version.id !== data.versionId || version.artifacts.length >= L.artifacts.max) return false;
    await tx.solutionArtifact.create({ data: { ...data, order: version.artifacts.length } });
    return true;
  });
  if (!added) return { message: "This solution changed meanwhile. Reload and try again.", values };
  refresh(found.solution.id, found.solution.problemId);
  return { ok: true, message: source === "LINK" ? "Link added." : "Code added." };
}

export async function removeArtifactAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const artifactId = str(formData, "artifactId");
  const removed = await withEditableVersion(str(formData, "solutionId"), user.id, async (tx, found) => {
    const artifact = found.version.artifacts.find((a) => a.id === artifactId);
    if (!artifact) return null;
    await tx.solutionArtifact.delete({ where: { id: artifact.id } });
    // Files are shared with earlier versions after "Create revision"; delete only unused ones.
    if (!artifact.fileId || (await tx.solutionArtifact.count({ where: { fileId: artifact.fileId } })) > 0) return { found, key: null };
    const file = await tx.fileObject.delete({ where: { id: artifact.fileId }, select: { key: true } });
    return { found, key: file.key };
  });
  if (!removed) return;
  if (removed.key) await deleteObject(removed.key).catch(() => {});
  refresh(removed.found.solution.id, removed.found.solution.problemId);
}

// ── Withdraw / discard / revise ────────────────────────────────

/** Withdraw at any time before acceptance (D.9). A never-submitted draft is deleted instead. */
export async function withdrawSolutionAction(formData: FormData): Promise<void> {
  const user = await requireVerifiedUser();
  const solution = await db.solution.findFirst({
    where: { id: str(formData, "solutionId"), solverId: user.id },
    select: { id: true, status: true, problemId: true, firstSubmittedAt: true, versions: { select: { artifacts: { select: { fileId: true } } } } },
  });
  if (!solution) redirect("/my-solutions");

  if (!solution.firstSubmittedAt) {
    // Re-checked under the lock: a submission in another tab must not be deleted.
    const files = await db.$transaction(async (tx) => {
      await lockSolution(tx, solution.id);
      const draft = await tx.solution.findFirst({
        where: { id: solution.id, firstSubmittedAt: null },
        select: { versions: { select: { artifacts: { select: { fileId: true } } } } },
      });
      if (!draft) return null;
      const fileIds = draft.versions.flatMap((v) => v.artifacts.flatMap((a) => (a.fileId ? [a.fileId] : [])));
      const objects = await tx.fileObject.findMany({ where: { id: { in: fileIds } }, select: { key: true } });
      await tx.solution.delete({ where: { id: solution.id } });
      await tx.fileObject.deleteMany({ where: { id: { in: fileIds } } });
      return objects;
    });
    if (!files) redirect(`/solutions/${solution.id}`);
    await Promise.allSettled(files.map((f) => deleteObject(f.key)));
    revalidatePath(`/problems/${solution.problemId}`);
    redirect(`/problems/${solution.problemId}?tab=solutions`);
  }

  await db.$transaction(async (tx) => {
    await transition(tx, solution, "WITHDRAWN", user.id, "Withdrawn by the solver", { withdrawnAt: new Date() });
    await tx.problemActivity.create({ data: { problemId: solution.problemId, actorId: user.id, type: "SOLUTION_WITHDRAWN", data: { solutionId: solution.id } } });
    await refreshSolutionCount(tx, solution.problemId);
    await refreshReviewState(tx, solution.problemId);
  });
  refresh(solution.id, solution.problemId);
  redirect(`/solutions/${solution.id}`);
}

/** "Create revision" (D.7): copies the latest submitted version into an editable draft v(n+1). */
export async function createRevisionAction(formData: FormData): Promise<void> {
  const user = await requireVerifiedUser();
  const solution = await db.solution.findFirst({
    where: { id: str(formData, "solutionId"), solverId: user.id, status: "CHANGES_REQUESTED" },
    include: { problem: { select: { status: true } }, versions: { orderBy: { number: "desc" }, take: 1, include: { artifacts: true, assessments: { where: { by: "SOLVER" } } } } },
  });
  const latest = solution?.versions[0];
  if (!solution || !latest) redirect("/my-solutions");
  if (!latest.submittedAt) redirect(editUrl(solution.id)); // a revision draft already exists
  if (!ACCEPTING_STATUSES.includes(solution.problem.status)) redirect(`/solutions/${solution.id}`);

  await db.$transaction(async (tx) => {
    await lockSolution(tx, solution.id);
    // A second click or tab may have created the revision while we waited for the lock.
    if (await tx.solutionVersion.count({ where: { solutionId: solution.id, number: latest.number + 1 } })) return;
    const next = await tx.solutionVersion.create({
      data: {
        solutionId: solution.id,
        number: latest.number + 1,
        title: latest.title,
        summary: latest.summary,
        explanation: latest.explanation,
        instructions: latest.instructions,
        noEvidenceReason: latest.noEvidenceReason,
        aiDisclosure: latest.aiDisclosure,
        licenseId: latest.licenseId,
      },
    });
    await tx.solutionArtifact.createMany({
      data: latest.artifacts.map(({ family, source, label, url, fileId, snippet, language, isEvidence, criterionIds, commitSha, githubSnapshot, order }) => ({
        versionId: next.id, family, source, label, url, fileId, snippet, language, isEvidence, criterionIds, commitSha, order,
        githubSnapshot: githubSnapshot ?? undefined,
      })),
    });
    await tx.criterionAssessment.createMany({
      data: latest.assessments.map(({ criterionIndex, criterionId, required, criterionText, result, note }) => ({ versionId: next.id, by: "SOLVER" as const, criterionIndex, criterionId, required, criterionText, result, note })),
    });
    await tx.solution.update({ where: { id: solution.id }, data: { currentVersion: next.number } });
  });
  redirect(editUrl(solution.id));
}
