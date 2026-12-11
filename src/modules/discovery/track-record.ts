/**
 * Creator track record (Blueprint C2, D.3): a small, honest signal on every problem card so
 * solvers can judge whether their work is likely to be reviewed.
 * Pure module. Median time to first review joins it when reviews exist (Phase 6/7).
 */
export type CreatorCounts = {
  /** Problems that are or were public. */
  published: number;
  /** Resolved with an accepted solution. */
  resolved: number;
  /** Closed without accepting any solution. */
  closedUnsolved: number;
};

export type TrackRecord = { label: string; detail: string; tone: "neutral" | "good" | "warn" };

export function describeTrackRecord(c: CreatorCounts): TrackRecord {
  const decided = c.resolved + c.closedUnsolved;
  if (decided > 0) {
    const rate = Math.round((c.resolved / decided) * 100);
    return {
      label: `Accepts ${rate}%`,
      detail: `${c.resolved} of ${decided} finished ${decided === 1 ? "problem" : "problems"} ended with an accepted solution`,
      tone: rate >= 60 ? "good" : rate < 30 && decided >= 3 ? "warn" : "neutral",
    };
  }
  if (c.published <= 1) {
    return { label: "New creator", detail: "First problem on Techsoul — no track record yet", tone: "neutral" };
  }
  return {
    label: `${c.published} problems posted`,
    detail: "None finished yet, so there is no acceptance rate",
    tone: "neutral",
  };
}
