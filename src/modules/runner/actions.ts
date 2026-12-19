"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { AiDisclosure, ArtifactFamily, ArtifactSource, CriterionResult } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { str } from "@/lib/form-data";
import { getCurrentUser } from "@/modules/auth/dal";
import { TERMS_VERSION, type FormState } from "@/modules/auth/schemas";
import { notify } from "@/modules/notifications/notify";
import { findPossibleSecrets } from "@/modules/problems/secrets";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { ACCEPTING_STATUSES, SOLUTION_LIMITS } from "@/modules/solutions/rules";
import { getSolutionForViewer, refreshReviewState, refreshSolutionCount, transition } from "@/modules/solutions/service";
import { refreshProblemCounters } from "@/modules/workspace/service";
import { executeChallenge, getRunnerAvailability } from "./executor";
import { RUNNER_LIMITS, getChallengeSpec } from "./rules";
import { recordAutomatedRun } from "./service";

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

  const code = str(formData, "code");
  const note = str(formData, "note").trim().slice(0, 500);
  const rawAi = str(formData, "aiDisclosure");
  const aiDisclosure: AiDisclosure =
    rawAi === "ASSISTED" || rawAi === "SUBSTANTIAL" ? rawAi : AiDisclosure.NONE;

  if (!code.trim()) {
    return { fieldErrors: { code: `Paste your updated ${spec.entryFile} code.` } };
  }
  if (Buffer.byteLength(code, "utf8") > RUNNER_LIMITS.maxCodeBytes) {
    return { fieldErrors: { code: `Code must be under ${RUNNER_LIMITS.maxCodeBytes / 1024} KB.` } };
  }
  if (findPossibleSecrets({ code, note }).length > 0) {
    return { fieldErrors: { code: "This looks like it contains a password or API key. Remove it before submitting." } };
  }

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
    return { message: "You already submitted a solution for this challenge. Open it to create a revision." };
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
    const solution = existing
      ? existing
      : await tx.solution.create({
          data: {
            problemId,
            solverId: user.id,
            status: "DRAFT",
            versions: { create: { number: 1, licenseId: "MIT" } },
          },
          select: { id: true, status: true },
        });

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

  // Immediately execute canonical tests if the isolated runner is enabled on this server.
  if (getRunnerAvailability().enabled) {
    try {
      const result = await executeChallenge(spec, code);
      await recordAutomatedRun({ versionId: created.versionId, spec, result });
    } catch (err) {
      console.error("[runner] quick-submit check failed:", err);
    }
  }

  after(() =>
    notify({
      userId: problem.creatorId,
      type: "solution.submitted",
      title: `New solution on “${problem.title}”`,
      body: "a solver submitted a quick-submit fix for your challenge.",
      url: `/solutions/${created.solutionId}`,
      email: true,
    }),
  );

  revalidatePath(`/problems/${problemId}`);
  revalidatePath(`/solutions/${created.solutionId}`);
  revalidatePath("/my-solutions");
  redirect(`/solutions/${created.solutionId}?submitted=1`);
}
