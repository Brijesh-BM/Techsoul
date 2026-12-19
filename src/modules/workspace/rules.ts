/**
 * Workspace rules (v1 §8, Blueprint D.4, E.8). Pure module: used by the UI, actions and tests.
 */
import type { CommentKind, ProblemActivityType, ProblemStatus } from "@/generated/prisma/enums";

const DAY = 24 * 3600 * 1000;

/** D.4: no activity for 14 days → reminder (Phase 7 jobs); 21 days → inactive. */
export const REMINDER_AFTER_DAYS = 14;
export const INACTIVE_AFTER_DAYS = 21;

export const LIMITS = {
  comment: { min: 2, max: 5000 },
  planNote: { max: 500 },
  pinnedClarifications: 20,
} as const;

export const COMMENT_KIND_LABELS: Record<CommentKind, string> = {
  COMMENT: "Comment",
  QUESTION: "Question",
  SUGGESTION: "Suggestion",
};

/** Statuses in which people can join, comment and the creator can pin (E.1 "active"). */
export const WORKSPACE_OPEN_STATUSES: ProblemStatus[] = ["OPEN", "IN_PROGRESS", "UNDER_REVIEW", "STALE"];

export function isInactive(lastActivityAt: Date, now = new Date()): boolean {
  return now.getTime() - lastActivityAt.getTime() >= INACTIVE_AFTER_DAYS * DAY;
}

/** The cutoff before which an attempt counts as inactive. */
export function inactiveCutoff(now = new Date()): Date {
  return new Date(now.getTime() - INACTIVE_AFTER_DAYS * DAY);
}

/** Comments per day by trust level (E.8: 20/day at level 1). */
export function commentsPerDay(trustLevel: number): number {
  if (trustLevel >= 3) return 300;
  if (trustLevel >= 2) return 100;
  return 20;
}

/**
 * E.1: the first "Start working" moves OPEN → IN_PROGRESS; when nobody is actively working any
 * more, IN_PROGRESS returns to OPEN. Other statuses are not changed by participation.
 */
export function statusAfterParticipation(status: ProblemStatus, activeWorkers: number): ProblemStatus {
  if (status === "OPEN" && activeWorkers > 0) return "IN_PROGRESS";
  if (status === "IN_PROGRESS" && activeWorkers === 0) return "OPEN";
  return status;
}

/** Same rules as usernames (3–30, starts with a letter). Code spans are ignored by the renderer. */
const MENTION = /(^|[^\w@/.-])@([a-zA-Z][a-zA-Z0-9_-]{2,29})(?![\w-])/g;

/** Distinct lowercase usernames mentioned in a text. */
export function extractMentions(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(MENTION)) out.add(m[2].toLowerCase());
  return [...out].slice(0, 20);
}

/** Splits text into plain parts and mentions (only for usernames in `known`). */
export function splitMentions(text: string, known: Set<string>): ({ text: string } | { username: string })[] {
  const parts: ({ text: string } | { username: string })[] = [];
  let last = 0;
  for (const m of text.matchAll(MENTION)) {
    const name = m[2];
    if (!known.has(name.toLowerCase())) continue;
    const start = m.index + m[1].length;
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ username: name });
    last = start + name.length + 1;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

type ActivityData = { revision?: number; summary?: string; fields?: string[]; excerpt?: string; version?: number; reason?: string } | null;

/** Human sentence for a timeline entry (v1 §8.7). The actor's name is prefixed by the UI. */
export function describeActivity(type: ProblemActivityType, data: ActivityData): string {
  switch (type) {
    case "PROBLEM_CREATED":
      return "published the problem";
    case "PROBLEM_UPDATED":
      return `updated the requirements (revision ${data?.revision ?? "?"})${data?.summary ? `: “${data.summary}”` : ""}`;
    case "PARTICIPANT_STARTED":
      return "started working on it";
    case "PARTICIPANT_LEFT":
      return "stopped working on it";
    case "DISCUSSION_STARTED":
      return data?.excerpt ? `started a discussion: “${data.excerpt}”` : "started a discussion";
    case "CLARIFICATION_PINNED":
      return `pinned a clarification (revision ${data?.revision ?? "?"})`;
    case "CLARIFICATION_UNPINNED":
      return `unpinned a clarification (revision ${data?.revision ?? "?"})`;
    case "SOLUTION_SUBMITTED":
      return "submitted a solution";
    case "SOLUTION_REVISED":
      return `submitted a revised solution (version ${data?.version ?? "?"})`;
    case "SOLUTION_WITHDRAWN":
      return "withdrew their solution";
    case "CHANGES_REQUESTED":
      return "requested changes to a solution";
    case "SOLUTION_REJECTED":
      return "declined a solution";
    case "SOLUTION_ACCEPTED":
      return "accepted a solution";
    case "PROBLEM_RESOLVED":
      return "marked the problem resolved";
    case "PROBLEM_CLOSED":
      return data?.reason ? `closed the problem (${data.reason})` : "closed the problem";
    case "PROBLEM_REOPENED":
      return "reopened the problem";
    case "APPEAL_OPENED":
      return "appealed a review decision";
    case "APPEAL_DECIDED":
      return "responded to an appeal";
    case "PROBLEM_STALE":
      return "was marked stale — no review for 30 days";
    case "PROBLEM_REACTIVATED":
      return "reactivated the problem";
    case "CONTRIBUTION_ADDED":
      return "shared a contribution";
    case "CONTRIBUTION_MARKED_USEFUL":
      return "marked a contribution as useful";
  }
}

/** First line of a text, shortened, for activity excerpts and summaries. */
export function excerpt(text: string, max = 80): string {
  // Strip Markdown syntax only — identifiers like plan_cache_mode keep their underscores.
  const plain = text
    .replace(/^\s{0,3}(#{1,6}|>)\s*/gm, "")
    .replace(/(\*\*|__|`)/g, "")
    .replace(/(^|\s)[*_](\S)/g, "$1$2")
    .replace(/(\S)[*_](?=\s|[.,;:!?]|$)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  const line = plain.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
}
