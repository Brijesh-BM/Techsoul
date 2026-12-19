"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/modules/auth/dal";
import type { FormState } from "@/modules/auth/schemas";
import { str } from "@/lib/form-data";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { getSolutionForViewer } from "@/modules/solutions/service";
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
