/**
 * Verification ladder. Each level says what somebody actually did, not how good the work is.
 * Pure module.
 */
import type { VerificationKind } from "@/generated/prisma/enums";

export const LEVELS = [
  { name: "Submitted", meaning: "Submitted by the solver. Nothing has been checked." },
  { name: "Evidence attached", meaning: "The solver attached evidence. Nobody else has confirmed it." },
  { name: "Creator reviewed", meaning: "The problem creator scored it against the acceptance criteria." },
  { name: "Reproduced", meaning: "Someone other than the solver ran it and reported the same result." },
  { name: "Verified", meaning: "The creator or a moderator recorded a passing test of a specific commit." },
] as const;

export type Level = 0 | 1 | 2 | 3 | 4;

export const VERIFICATION_KINDS: Record<VerificationKind, string> = {
  REPRODUCTION: "I reproduced it",
  CONTROLLED_TEST: "I tested a specific commit",
};

export const METHOD_LIMITS = { min: 20, max: 2000, environment: 200 } as const;
export const VERIFICATIONS_PER_DAY = 20;

export function verificationLevel(input: {
  hasEvidence: boolean;
  creatorReviewed: boolean;
  records: { kind: VerificationKind; passed: boolean; removedAt?: Date | null }[];
}): Level {
  const passed = input.records.filter((r) => r.passed && !r.removedAt);
  if (passed.some((r) => r.kind === "CONTROLLED_TEST")) return 4;
  if (passed.some((r) => r.kind === "REPRODUCTION")) return 3;
  if (input.creatorReviewed) return 2;
  return input.hasEvidence ? 1 : 0;
}

/** Nobody vouches for their own work; only the creator or staff can record a controlled test. */
export function allowedKinds(viewer: { isSolver: boolean; isCreator: boolean; isStaff: boolean }): VerificationKind[] {
  if (viewer.isSolver) return [];
  return viewer.isCreator || viewer.isStaff ? ["REPRODUCTION", "CONTROLLED_TEST"] : ["REPRODUCTION"];
}

export function verificationErrors(input: { kind: VerificationKind; outcome: string; method: string; environment: string; commitSha: string }) {
  const errors: Record<string, string> = {};
  if (input.outcome !== "passed" && input.outcome !== "failed") errors.outcome = "Say whether it passed.";
  if (input.method.length < METHOD_LIMITS.min) errors.method = `Describe what you ran and saw (at least ${METHOD_LIMITS.min} characters).`;
  if (input.method.length > METHOD_LIMITS.max) errors.method = `Keep it under ${METHOD_LIMITS.max} characters.`;
  if (input.environment.length > METHOD_LIMITS.environment) errors.environment = `Keep it under ${METHOD_LIMITS.environment} characters.`;
  if (input.commitSha && !/^[0-9a-f]{40}$/.test(input.commitSha)) errors.commitSha = "Paste the full 40-character commit SHA.";
  else if (!input.commitSha && input.kind === "CONTROLLED_TEST") errors.commitSha = "A controlled test names the commit that was tested.";
  return errors;
}
