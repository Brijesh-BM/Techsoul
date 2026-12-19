/** Partial contributions: public findings others can build on. Pure module. */
import type { ContributionKind } from "@/generated/prisma/enums";

export const CONTRIBUTION_KINDS: Record<ContributionKind, string> = {
  ROOT_CAUSE: "Root cause",
  REPRODUCTION: "Reproduction",
  PARTIAL_FIX: "Partial fix",
  TEST: "Test",
  FINDING: "Finding",
};

export const CONTRIBUTION_LIMITS = {
  title: { min: 10, max: 120 },
  body: { min: 30, max: 5000 },
  url: 1000,
  perDay: 10,
} as const;

export const USEFUL_CONTRIBUTION_POINTS = 15;

/** Anti-farming: one creator can give the same person reputation for at most this many contributions. */
export const REWARDED_PER_CREATOR = 5;
