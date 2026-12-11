/**
 * Reputation, tiers, badges and reliability (Blueprint E.7). Pure module.
 */

export const TIERS = [
  { name: "Master", min: 3000, accepted: 15, domains: 2 },
  { name: "Expert", min: 1000, accepted: 5, domains: 1 },
  { name: "Solver", min: 200, accepted: 1, domains: 0 },
  { name: "Contributor", min: 50, accepted: 0, domains: 0 },
  { name: "Newcomer", min: 0, accepted: 0, domains: 0 },
] as const;

export type TierName = (typeof TIERS)[number]["name"];

/** A tier needs the points and its accepted-solution requirement (E.7 "Plus" column). */
export function tierFor(reputation: number, accepted: number, domainsWithAccepted: number): TierName {
  return TIERS.find((t) => reputation >= t.min && accepted >= t.accepted && domainsWithAccepted >= t.domains)!.name;
}

/** Next tier and what is missing, for "progress to next tier". */
export function nextTier(reputation: number, accepted: number, domainsWithAccepted: number) {
  const current = tierFor(reputation, accepted, domainsWithAccepted);
  const idx = TIERS.findIndex((t) => t.name === current);
  if (idx === 0) return null;
  const next = TIERS[idx - 1];
  return {
    name: next.name,
    pointsNeeded: Math.max(0, next.min - reputation),
    acceptedNeeded: Math.max(0, next.accepted - accepted),
    domainsNeeded: Math.max(0, next.domains - domainsWithAccepted),
  };
}

/**
 * Reliability (E.7, Topcoder-inspired) = submitted ÷ "Start working" attempts over the last 15
 * attempts. Shown only after 3 or more attempts. `attempts` is newest first: true = submitted.
 */
export function reliability(attempts: boolean[]): number | null {
  const recent = attempts.slice(0, 15);
  if (recent.length < 3) return null;
  return Math.round((recent.filter(Boolean).length / recent.length) * 100);
}

export type BadgeStats = {
  accepted: number;
  maxAcceptedInOneDomain: number;
  reliability: number | null;
  attempts: number;
  medianReviewDays: number | null;
  reviewsGiven: number;
  pinnedClarifications: number;
};

export type Badge = { id: string; name: string; description: string };

/** Badges earned (E.7 examples). Computed from data, so they can never drift from reality. */
export function badgesFor(s: BadgeStats): Badge[] {
  const out: Badge[] = [];
  if (s.accepted >= 1) out.push({ id: "first-solve", name: "First Solve", description: "Had a solution accepted" });
  if (s.maxAcceptedInOneDomain >= 3) out.push({ id: "domain-specialist", name: "Domain Specialist", description: "3 accepted solutions in one domain" });
  if (s.reliability !== null && s.attempts >= 5 && s.reliability >= 90) out.push({ id: "reliable", name: "Reliable", description: "Submits on 90%+ of attempts (5+ attempts)" });
  if (s.medianReviewDays !== null && s.reviewsGiven >= 3 && s.medianReviewDays < 3) out.push({ id: "fast-reviewer", name: "Fast Reviewer", description: "Reviews solutions in under 3 days (median)" });
  if (s.pinnedClarifications >= 5) out.push({ id: "clear-communicator", name: "Clear Communicator", description: "5 replies pinned as clarifications" });
  return out;
}

/** Median of a list (null when empty). */
export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
