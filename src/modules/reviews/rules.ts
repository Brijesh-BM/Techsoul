/**
 * Review rules (v1 §10, Blueprint D.6–D.11, C11). Pure module, shared by UI, actions and tests.
 */
import type { CloseReason, CriterionResult, ReviewDecision } from "@/generated/prisma/enums";

export const REVIEW_LIMITS = {
  rejectFeedback: 30, // C11: rejection needs written feedback of 30+ characters
  changesFeedback: 10,
  feedbackMax: 5000,
  appealReason: 30,
  appealResponse: 10,
  overrideReason: 30,
  honorableNote: 300,
  closeNote: 1000,
} as const;

export const APPEAL_WINDOW_DAYS = 7; // D.10: appeal within 7 days of a rejection
export const APPEAL_RESPONSE_DAYS = 7; // D.10: the creator has 7 days to respond

export const DECISION_LABELS: Record<ReviewDecision, string> = {
  ACCEPT: "Accepted",
  REQUEST_CHANGES: "Changes requested",
  REJECT: "Rejected",
};

export const CLOSE_REASONS: Record<CloseReason, string> = {
  SOLVED_ELSEWHERE: "Solved elsewhere",
  NO_LONGER_NEEDED: "No longer needed",
  REQUIREMENTS_CHANGED: "Requirements changed too much",
  OTHER: "Other",
};

/**
 * D.6 decision requirements. Accept: complete scorecard; if any criterion isn't fully met, the
 * creator must confirm that and justify it. Request changes: written feedback.
 * Reject: 30+ characters of feedback and at least one criterion marked "Not met" (C11).
 * Returns field errors (empty = valid).
 */
export function validateReview(
  decision: ReviewDecision,
  scorecard: (CriterionResult | null)[],
  feedback: string,
  criteriaCount: number,
  acceptUnmet = false,
  required: boolean[] = [],
): Record<string, string> {
  const errors: Record<string, string> = {};
  const complete = scorecard.length === criteriaCount && scorecard.every(Boolean);
  const text = feedback.trim();
  if (text.length > REVIEW_LIMITS.feedbackMax) errors.feedback = "Feedback is too long.";
  if (decision === "ACCEPT" && !complete) errors.scorecard = "Assess every criterion before accepting.";
  if (decision === "ACCEPT" && complete) Object.assign(errors, unmetAcceptanceErrors(scorecard, text, acceptUnmet, required));
  if (decision === "REQUEST_CHANGES" && text.length < REVIEW_LIMITS.changesFeedback) {
    errors.feedback = "Explain what should change.";
  }
  if (decision === "REJECT") {
    if (text.length < REVIEW_LIMITS.rejectFeedback) errors.feedback = `Rejections need at least ${REVIEW_LIMITS.rejectFeedback} characters of feedback.`;
    if (!scorecard.includes("NOT_MET")) errors.scorecard = "Mark at least one criterion as “Not met” to reject.";
  }
  return errors;
}

/** Accepting work that misses a criterion is allowed only on purpose, with a recorded reason. */
export function unmetAcceptanceErrors(
  scorecard: (CriterionResult | null)[],
  reason: string,
  confirmed: boolean,
  /** By position; a criterion counts as required unless explicitly false. */
  required: boolean[] = [],
): Record<string, string> {
  if (scorecard.length > 0 && scorecard.every((r, i) => r === "MET" || required[i] === false)) return {};
  const errors: Record<string, string> = {};
  if (!confirmed) errors.acceptUnmet = "Not every criterion is met. Tick the box to accept anyway, or request changes.";
  if (reason.trim().length < REVIEW_LIMITS.overrideReason) {
    errors.feedback = `Explain why you accept it anyway (at least ${REVIEW_LIMITS.overrideReason} characters).`;
  }
  return errors;
}

const DAY = 24 * 3600 * 1000;

/** Whether a rejection (at `rejectedAt`) can still be appealed. Only one appeal per solution. */
export function canAppeal(rejectedAt: Date, alreadyAppealed: boolean, now = new Date()): boolean {
  return !alreadyAppealed && now.getTime() - rejectedAt.getTime() <= APPEAL_WINDOW_DAYS * DAY;
}

export type DiffLine = { type: "same" | "add" | "del"; text: string };

/** Line diff (LCS) for the "What changed" view (D.7). Bounded to keep it cheap. */
export function lineDiff(before: string, after: string, maxLines = 2000): DiffLine[] {
  const a = before.split("\n").slice(0, maxLines);
  const b = after.split("\n").slice(0, maxLines);
  const n = a.length;
  const m = b.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ type: "same", text: a[i] });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      out.push({ type: "del", text: a[i++] });
    } else {
      out.push({ type: "add", text: b[j++] });
    }
  }
  while (i < n) out.push({ type: "del", text: a[i++] });
  while (j < m) out.push({ type: "add", text: b[j++] });
  return out;
}

type ArtifactKey = { label: string; source: string; url: string | null; fileId: string | null; snippet: string | null };
const key = (a: ArtifactKey) => `${a.source}|${a.url ?? ""}|${a.fileId ?? ""}|${a.snippet ?? ""}|${a.label}`;

/** Artifacts added and removed between two versions (D.7). Same content and label = unchanged. */
export function artifactChanges<T extends ArtifactKey>(before: T[], after: T[]) {
  const was = new Set(before.map(key));
  const now = new Set(after.map(key));
  return { added: after.filter((a) => !was.has(key(a))), removed: before.filter((a) => !now.has(key(a))) };
}
