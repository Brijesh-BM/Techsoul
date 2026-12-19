"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { AiDisclosure, ArtifactFamily, ArtifactSource, CriterionResult, type SolutionStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { str } from "@/lib/form-data";
import { getCurrentUser } from "@/modules/auth/dal";
import { TERMS_VERSION, type FormState } from "@/modules/auth/schemas";
import { notify } from "@/modules/notifications/notify";
import { findPossibleSecrets } from "@/modules/problems/secrets";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { ACCEPTING_STATUSES, SOLUTION_LIMITS } from "@/modules/solutions/rules";
import { getSolutionForViewer, lockSolution, refreshReviewState, refreshSolutionCount, transition } from "@/modules/solutions/service";
import { refreshProblemCounters, touchParticipant } from "@/modules/workspace/service";
import { executeChallenge, getRunnerAvailability } from "./executor";
import { RUNNER_LIMITS, getChallengeSpec } from "./rules";
import { recordAutomatedRun } from "./service";

const RETRYABLE_CHALLENGE_STATUSES: SolutionStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "CHANGES_REQUESTED",
  "REVISED",
  "WITHDRAWN",
];

/**
 * Triggers an automated sandboxed test run against the canonical challenge test suite for a
 * submitted solution version that contains a code snippet artifact.
 */
export async function runChallengeCheckAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user?.emailVerified) return { message: "Sign in with a verified account to run automated checks." };

  const availability = getRunnerAvailability();
  if (!availability.enabled) return { message: availability.reason };

  const solutionId = str(formData, "solutionId");
  const versionId = str(formData, "versionId");
  const solution = await getSolutionForViewer(solutionId, user);
  const version = solution?.versions.find((v) => v.id === versionId);
  if (!solution || !version?.submittedAt || solution.removedAt || solution.status === "WITHDRAWN") {
    return { message: "This version can't be tested right now." };
  }
  if (!solution.isSolver && !solution.isCreator && !solution.viewerIsStaff) {
    return { message: "You don't have permission to run checks on this solution." };
  }

  const spec = getChallengeSpec(solution.problem.id);
  if (!spec) return { message: "Automated checks are only available for built-in practice challenges." };

  // Find a matching code snippet artifact (exact filename match first, otherwise the first code snippet).
  const snippets = version.artifacts.filter((a) => a.source === "SNIPPET" && a.snippet);
  const matched =
    snippets.find((a) => a.label.trim().toLowerCase() === spec.entryFile.toLowerCase()) ??
    snippets.find((a) => a.family === "CODE") ??
    snippets[0];
  if (!matched?.snippet) {
    return { message: `Attach your ${spec.entryFile} code as a snippet artifact to run automated tests.` };
  }

  const limit = await consumeRateLimit(`runner:${user.id}`, RUNNER_LIMITS.runsPerHourPerUser, 3600);
  if (!limit.ok) {
    return { message: `Rate limit reached. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };
  }

  try {
    const result = await executeChallenge(spec, matched.snippet);
    const commitSha = version.artifacts.find((a) => a.commitSha)?.commitSha ?? null;
    await recordAutomatedRun({ versionId: version.id, spec, result, commitSha });
    revalidatePath(`/solutions/${solution.id}`);
    revalidatePath(`/u/${solution.solver.username}`);
    return result.passed
      ? { ok: true, message: `All ${result.passedCount} canonical tests passed in ${result.durationMs}ms! Level 4 Verified recorded.` }
      : { message: `Tests failed (${result.passedCount} passed, ${result.failedCount} failed). Check Verification below for details.` };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Automated runner failed unexpectedly.";
    return { message };
  }
}

function validateChallengeInput(
  specEntryFile: string,
  formData: FormData,
): { error: FormState } | { code: string; note: string; aiDisclosure: AiDisclosure } {
  const code = str(formData, "code");
  const note = str(formData, "note").trim().slice(0, 500);
  const rawAi = str(formData, "aiDisclosure");
  const aiDisclosure: AiDisclosure =
    rawAi === "ASSISTED" || rawAi === "SUBSTANTIAL" ? rawAi : AiDisclosure.NONE;

  if (!code.trim()) {
    return { error: { fieldErrors: { code: `Paste your updated ${specEntryFile} code.` } } };
  }
  if (Buffer.byteLength(code, "utf8") > RUNNER_LIMITS.maxCodeBytes) {
    return { error: { fieldErrors: { code: `Code must be under ${RUNNER_LIMITS.maxCodeBytes / 1024} KB.` } } };
  }
  if (findPossibleSecrets({ code, note }).length > 0) {
    return { error: { fieldErrors: { code: "This looks like it contains a password or API key. Remove it before submitting." } } };
  }
  return { code, note, aiDisclosure };
}

/**
 * Low-friction single-form submission for built-in practice challenges (`challenge-<key>`).
 * Skips the heavy multi-field wizard essay: paste code, submit, and run canonical tests immediately
 * when the isolated runner is enabled.
 */
export async function quickSubmitChallengeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user?.emailVerified) return { message: "Sign in with a verified account to submit a challenge fix." };

  const problemId = str(formData, "problemId");
  const spec = getChallengeSpec(problemId);
  if (!spec) return { message: "Quick submit is only available for built-in practice challenges." };

  const validated = validateChallengeInput(spec.entryFile, formData);
  if ("error" in validated) return validated.error;
  const { code, note, aiDisclosure } = validated;

  const limit = await consumeRateLimit(`quick-submit:${user.id}`, RUNNER_LIMITS.runsPerHourPerUser, 3600);
  if (!limit.ok) {
    return { message: `Rate limit reached. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };
  }

  const problem = await db.problem.findFirst({
    where: { id: problemId, visibility: "PUBLIC", status: { in: ACCEPTING_STATUSES } },
    select: {
      id: true,
      title: true,
      creatorId: true,
      currentRevision: true,
      deadlineAt: true,
      criteria: { orderBy: { order: "asc" }, select: { id: true, text: true, required: true } },
    },
  });
  if (!problem || problem.creatorId === user.id || (problem.deadlineAt && problem.deadlineAt < new Date())) {
    return { message: "This challenge is not accepting submissions right now." };
  }

  const existing = await db.solution.findUnique({
    where: { problemId_solverId: { problemId, solverId: user.id } },
    select: { id: true, status: true },
  });
  if (existing && existing.status !== "DRAFT") {
    return { message: "You already have a solution for this challenge. Open it to submit an updated version." };
  }

  const now = new Date();
  const title = `Fix for ${spec.key} (${spec.entryFile})`.slice(0, SOLUTION_LIMITS.title.max);
  const summary = (note || `Updated ${spec.entryFile} submitted via challenge quick-submit for verification.`).slice(
    0,
    SOLUTION_LIMITS.summary.max,
  );
  const explanation = (
    note
      ? `${note}\n\nSubmitted via challenge quick-submit with \`${spec.entryFile}\` attached for automated verification.`
      : `Submitted via challenge quick-submit with \`${spec.entryFile}\` attached for canonical test verification.`
  ).slice(0, SOLUTION_LIMITS.explanation.max);

  const created = await db.$transaction(async (tx) => {
    let solution = existing;
    if (solution) {
      // Serialise against any concurrent autosave or submit in another tab.
      await lockSolution(tx, solution.id);
      const locked = await tx.solution.findUnique({
        where: { id: solution.id },
        select: { id: true, status: true },
      });
      if (!locked || locked.status !== "DRAFT") return null;
      solution = locked;
    } else {
      solution = await tx.solution.create({
        data: {
          problemId,
          solverId: user.id,
          status: "DRAFT",
          versions: { create: { number: 1, licenseId: "MIT" } },
        },
        select: { id: true, status: true },
      });
    }

    const version = await tx.solutionVersion.upsert({
      where: { solutionId_number: { solutionId: solution.id, number: 1 } },
      create: {
        solutionId: solution.id,
        number: 1,
        title,
        summary,
        explanation,
        aiDisclosure,
        licenseId: "MIT",
        problemRevision: problem.currentRevision,
        termsVersion: TERMS_VERSION,
        submittedAt: now,
      },
      update: {
        title,
        summary,
        explanation,
        aiDisclosure,
        licenseId: "MIT",
        problemRevision: problem.currentRevision,
        termsVersion: TERMS_VERSION,
        submittedAt: now,
      },
      select: { id: true },
    });

    await tx.solutionArtifact.deleteMany({ where: { versionId: version.id, source: ArtifactSource.SNIPPET } });
    await tx.solutionArtifact.create({
      data: {
        versionId: version.id,
        family: ArtifactFamily.CODE,
        source: ArtifactSource.SNIPPET,
        label: spec.entryFile,
        snippet: code,
        language: spec.runtime === "node" ? "javascript" : "python",
        isEvidence: true,
        criterionIds: problem.criteria.map((c) => c.id),
        order: 0,
      },
    });

    await tx.criterionAssessment.deleteMany({ where: { versionId: version.id, by: "SOLVER" } });
    if (problem.criteria.length > 0) {
      await tx.criterionAssessment.createMany({
        data: problem.criteria.map((c, index) => ({
          versionId: version.id,
          by: "SOLVER" as const,
          criterionIndex: index,
          criterionId: c.id,
          criterionText: c.text,
          required: c.required,
          result: CriterionResult.MET,
          note: "Submitted via quick-submit.",
        })),
      });
    }

    await transition(tx, solution, "SUBMITTED", user.id, "Submitted via challenge quick-submit.", {
      submittedVersion: 1,
      firstSubmittedAt: now,
      lastSubmittedAt: now,
    });

    const participant = await tx.workspaceParticipant.findUnique({
      where: { problemId_userId: { problemId, userId: user.id } },
      select: { leftAt: true, kind: true },
    });
    if (!participant || participant.leftAt || participant.kind !== "WORKING") {
      await tx.workspaceParticipant.upsert({
        where: { problemId_userId: { problemId, userId: user.id } },
        create: { problemId, userId: user.id, kind: "WORKING", startedAt: now },
        update: { kind: "WORKING", leftAt: null, startedAt: now, lastActivityAt: now },
      });
      await tx.problemActivity.create({ data: { problemId, actorId: user.id, type: "PARTICIPANT_STARTED" } });
    }

    await tx.problemActivity.create({
      data: { problemId, actorId: user.id, type: "SOLUTION_SUBMITTED", data: { solutionId: solution.id, quick: true } },
    });
    await refreshSolutionCount(tx, problemId);
    await refreshReviewState(tx, problemId);
    await refreshProblemCounters(tx, problemId, false);
    return { solutionId: solution.id, versionId: version.id };
  });

  if (!created) {
    return { message: "This solution changed in another tab. Open it to continue." };
  }

  let checkStatus: "passed" | "failed" | "error" | null = null;
  if (getRunnerAvailability().enabled) {
    try {
      const result = await executeChallenge(spec, code);
      await recordAutomatedRun({ versionId: created.versionId, spec, result });
      checkStatus = result.passed ? "passed" : "failed";
    } catch (err) {
      console.error("[runner] quick-submit check failed:", err);
      checkStatus = "error";
    }
  }

  // Only notify the creator right away when runner is off (human review needed) or tests passed.
  if (checkStatus === null || checkStatus === "passed") {
    after(() =>
      notify({
        userId: problem.creatorId,
        type: "solution.submitted",
        title: `New solution on “${problem.title}”`,
        body: checkStatus === "passed"
          ? "a solver submitted a challenge fix that passed all automated canonical tests."
          : "a solver submitted a quick-submit fix for your challenge.",
        url: `/solutions/${created.solutionId}`,
        email: true,
      }),
    );
  }

  revalidatePath(`/problems/${problemId}`);
  revalidatePath(`/solutions/${created.solutionId}`);
  revalidatePath("/my-solutions");
  redirect(`/solutions/${created.solutionId}?submitted=1${checkStatus ? `&check=${checkStatus}` : ""}`);
}

/**
 * Lets solvers iterate cleanly on built-in practice challenges without permanent lockout after
 * a failed automated test run or withdrawal. Preserves every prior version append-only.
 */
export async function retryChallengeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user?.emailVerified) return { message: "Sign in with a verified account to submit a new version." };

  const solutionId = str(formData, "solutionId");
  const solutionMeta = await db.solution.findFirst({
    where: { id: solutionId, solverId: user.id, removedAt: null },
    select: {
      id: true,
      problemId: true,
      problem: {
        select: {
          title: true,
          creatorId: true,
          status: true,
          visibility: true,
          currentRevision: true,
          deadlineAt: true,
          criteria: { orderBy: { order: "asc" }, select: { id: true, text: true, required: true } },
        },
      },
    },
  });
  if (!solutionMeta) return { message: "Solution not found." };

  const spec = getChallengeSpec(solutionMeta.problemId);
  if (!spec) return { message: "Direct retries are only available for built-in practice challenges." };
  if (
    solutionMeta.problem.visibility !== "PUBLIC" ||
    !ACCEPTING_STATUSES.includes(solutionMeta.problem.status) ||
    (solutionMeta.problem.deadlineAt && solutionMeta.problem.deadlineAt < new Date())
  ) {
    return { message: "This challenge is no longer accepting submissions." };
  }

  const validated = validateChallengeInput(spec.entryFile, formData);
  if ("error" in validated) return validated.error;
  const { code, note, aiDisclosure } = validated;

  const limit = await consumeRateLimit(`quick-submit:${user.id}`, RUNNER_LIMITS.runsPerHourPerUser, 3600);
  if (!limit.ok) {
    return { message: `Rate limit reached. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };
  }

  const now = new Date();
  const updated = await db.$transaction(async (tx) => {
    await lockSolution(tx, solutionMeta.id);
    const current = await tx.solution.findUnique({
      where: { id: solutionMeta.id },
      select: {
        id: true,
        status: true,
        currentVersion: true,
        firstSubmittedAt: true,
        removedAt: true,
        versions: { orderBy: { number: "desc" }, take: 1, select: { number: true, licenseId: true } },
      },
    });
    if (!current || current.removedAt || !RETRYABLE_CHALLENGE_STATUSES.includes(current.status)) {
      return null;
    }

    const nextNumber = (current.versions[0]?.number ?? current.currentVersion) + 1;
    const changeNote = (note || `Updated ${spec.entryFile} (attempt v${nextNumber}).`).slice(0, SOLUTION_LIMITS.changeNote.max);
    const version = await tx.solutionVersion.create({
      data: {
        solutionId: current.id,
        number: nextNumber,
        title: `Fix for ${spec.key} (${spec.entryFile})`.slice(0, SOLUTION_LIMITS.title.max),
        summary: (note || `Updated ${spec.entryFile} (v${nextNumber}) submitted for verification.`).slice(0, SOLUTION_LIMITS.summary.max),
        explanation: (
          note
            ? `${note}\n\nSubmitted as v${nextNumber} via challenge retry with \`${spec.entryFile}\`.`
            : `Submitted as v${nextNumber} via challenge retry with \`${spec.entryFile}\`.`
        ).slice(0, SOLUTION_LIMITS.explanation.max),
        changeNote,
        aiDisclosure,
        licenseId: current.versions[0]?.licenseId ?? "MIT",
        problemRevision: solutionMeta.problem.currentRevision,
        termsVersion: TERMS_VERSION,
        submittedAt: now,
      },
      select: { id: true },
    });

    await tx.solutionArtifact.create({
      data: {
        versionId: version.id,
        family: ArtifactFamily.CODE,
        source: ArtifactSource.SNIPPET,
        label: spec.entryFile,
        snippet: code,
        language: spec.runtime === "node" ? "javascript" : "python",
        isEvidence: true,
        criterionIds: solutionMeta.problem.criteria.map((c) => c.id),
        order: 0,
      },
    });

    if (solutionMeta.problem.criteria.length > 0) {
      await tx.criterionAssessment.createMany({
        data: solutionMeta.problem.criteria.map((c, index) => ({
          versionId: version.id,
          by: "SOLVER" as const,
          criterionIndex: index,
          criterionId: c.id,
          criterionText: c.text,
          required: c.required,
          result: CriterionResult.MET,
          note: `Submitted via challenge retry (v${nextNumber}).`,
        })),
      });
    }

    // Practice-challenge retry bypasses the strict E.2 generic lockout for WITHDRAWN / SUBMITTED.
    const nextStatus: SolutionStatus = current.status === "WITHDRAWN" ? "SUBMITTED" : "REVISED";
    const claimed = await tx.solution.updateMany({
      where: { id: current.id, status: current.status },
      data: {
        status: nextStatus,
        currentVersion: nextNumber,
        submittedVersion: nextNumber,
        lastSubmittedAt: now,
        ...(current.firstSubmittedAt ? {} : { firstSubmittedAt: now }),
        withdrawnAt: null,
      },
    });
    if (claimed.count !== 1) return null;

    await tx.solutionStatusEvent.create({
      data: {
        solutionId: current.id,
        from: current.status,
        to: nextStatus,
        actorId: user.id,
        note: changeNote,
      },
    });
    await tx.problemActivity.create({
      data: { problemId: solutionMeta.problemId, actorId: user.id, type: "SOLUTION_REVISED", data: { solutionId: current.id, version: nextNumber, quick: true } },
    });
    await touchParticipant(tx, solutionMeta.problemId, user.id);
    await refreshSolutionCount(tx, solutionMeta.problemId);
    await refreshReviewState(tx, solutionMeta.problemId);
    return { solutionId: current.id, versionId: version.id, versionNumber: nextNumber };
  });

  if (!updated) {
    return { message: "This solution can't be retried right now." };
  }

  let checkStatus: "passed" | "failed" | "error" | null = null;
  if (getRunnerAvailability().enabled) {
    try {
      const result = await executeChallenge(spec, code);
      await recordAutomatedRun({ versionId: updated.versionId, spec, result });
      checkStatus = result.passed ? "passed" : "failed";
    } catch (err) {
      console.error("[runner] retry check failed:", err);
      checkStatus = "error";
    }
  }

  if (checkStatus === null || checkStatus === "passed") {
    after(() =>
      notify({
        userId: solutionMeta.problem.creatorId,
        type: "solution.revised",
        title: `Revised solution for “${solutionMeta.problem.title}”`,
        body: checkStatus === "passed"
          ? `a solver submitted v${updated.versionNumber}, which passed all automated canonical tests.`
          : `a solver submitted v${updated.versionNumber} of their challenge fix.`,
        url: `/solutions/${updated.solutionId}`,
        email: true,
      }),
    );
  }

  revalidatePath(`/problems/${solutionMeta.problemId}`);
  revalidatePath(`/solutions/${updated.solutionId}`);
  revalidatePath("/my-solutions");
  redirect(`/solutions/${updated.solutionId}?submitted=1&v=${updated.versionNumber}${checkStatus ? `&check=${checkStatus}` : ""}`);
}
