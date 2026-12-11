/**
 * Creator track record (Blueprint C2, D.3, D.9): a small, honest signal on every problem card
 * so solvers can judge whether their work is likely to be reviewed. Pure module.
 */
export type CreatorCounts = {
  /** Problems that are or were public. */
  published: number;
  /** Resolved with an accepted solution. */
  resolved: number;
  /** Closed without accepting any solution, after solutions were submitted (D.11). */
  closedUnsolved: number;
  /** Median days from a submission to the creator's first review decision. */
  medianReviewDays?: number | null;
  /** Problems with a solution waiting 14+ days for a response (D.9). */
  awaiting?: number;
};

export type TrackRecord = { label: string; detail: string; tone: "neutral" | "good" | "warn" };

const days = (d: number) => (d < 1 ? "under a day" : `~${Math.round(d)} ${Math.round(d) === 1 ? "day" : "days"}`);

export function describeTrackRecord(c: CreatorCounts): TrackRecord {
  const decided = c.resolved + c.closedUnsolved;
  const replies = c.medianReviewDays != null ? ` · replies in ${days(c.medianReviewDays)}` : "";
  const awaiting = c.awaiting ? ` ${c.awaiting} ${c.awaiting === 1 ? "problem has" : "problems have"} solutions waiting 14+ days.` : "";
  if (decided > 0) {
    const rate = Math.round((c.resolved / decided) * 100);
    return {
      label: `Accepts ${rate}%${replies}`,
      detail: `${c.resolved} of ${decided} finished ${decided === 1 ? "problem" : "problems"} ended with an accepted solution.${awaiting}`,
      tone: c.awaiting ? "warn" : rate >= 60 ? "good" : rate < 30 && decided >= 3 ? "warn" : "neutral",
    };
  }
  if (c.published <= 1) {
    return {
      label: replies ? `New creator${replies}` : "New creator",
      detail: `First problem on Techsoul — no track record yet.${awaiting}`,
      tone: c.awaiting ? "warn" : "neutral",
    };
  }
  return {
    label: `${c.published} problems posted${replies}`,
    detail: `None finished yet, so there is no acceptance rate.${awaiting}`,
    tone: c.awaiting ? "warn" : "neutral",
  };
}
