/** Reporting and moderation rules (v1 §17, Blueprint D.12). Pure module. */
import type { ReportReason, ReportTargetType } from "@/generated/prisma/enums";

export const REPORT_REASONS: Record<ReportReason, string> = {
  SPAM: "Spam",
  FAKE_PROBLEM: "Fake problem",
  ABUSE: "Abuse or harassment",
  MALICIOUS_FILE: "Malicious file",
  UNAUTHORIZED_SECURITY: "Unauthorized security challenge",
  MISLEADING: "Misleading",
  INAPPROPRIATE: "Inappropriate",
  COPYRIGHT: "Copyright",
  UNDISCLOSED_AI: "AI-generated, not disclosed",
};

/** Which reasons make sense for which target (keeps the report form short and relevant). */
export const REASONS_FOR: Record<ReportTargetType, ReportReason[]> = {
  PROBLEM: ["SPAM", "FAKE_PROBLEM", "UNAUTHORIZED_SECURITY", "MALICIOUS_FILE", "MISLEADING", "INAPPROPRIATE", "COPYRIGHT", "ABUSE"],
  SOLUTION: ["MALICIOUS_FILE", "UNDISCLOSED_AI", "COPYRIGHT", "SPAM", "INAPPROPRIATE", "MISLEADING", "ABUSE"],
  COMMENT: ["SPAM", "ABUSE", "INAPPROPRIATE", "MISLEADING", "UNDISCLOSED_AI"],
  USER: ["SPAM", "ABUSE", "INAPPROPRIATE", "MISLEADING"],
  CONTRIBUTION: ["SPAM", "ABUSE", "INAPPROPRIATE", "MISLEADING", "UNDISCLOSED_AI", "COPYRIGHT"],
  VERIFICATION: ["MISLEADING", "SPAM", "ABUSE", "INAPPROPRIATE"],
};

export const TARGET_LABELS: Record<ReportTargetType, string> = {
  PROBLEM: "Problem",
  SOLUTION: "Solution",
  COMMENT: "Comment",
  USER: "User",
  CONTRIBUTION: "Contribution",
  VERIFICATION: "Verification check",
};

/** E.7: content removed by moderation costs its author 50 reputation (once per item). */
export const REMOVAL_PENALTY = -50;

export const REPORTS_PER_DAY = 20;

/** A technology suggestion name: letters, digits, spaces and common symbols (C++, C#, .NET, Node.js). */
export function cleanTechnologyName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 40) return null;
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .+#\-/]*$/u.test(name) && !/^\.[\p{L}]/u.test(name)) return null;
  return name;
}
