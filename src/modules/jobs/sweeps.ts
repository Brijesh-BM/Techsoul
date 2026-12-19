import "server-only";
import { Client } from "pg";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { notify, type NotifyInput } from "@/modules/notifications/notify";
import { AWAITING_REVIEW, refreshReviewState, transition } from "@/modules/solutions/service";
import { REMINDER_AFTER_DAYS } from "@/modules/workspace/rules";
import { inactiveCutoff } from "@/modules/workspace/rules";
import { refreshProblemCounters } from "@/modules/workspace/service";

const DAY = 24 * 3600 * 1000;
const ago = (days: number, now: Date) => new Date(now.getTime() - days * DAY);
/** Bounds each sweep run so large backlogs drain safely across cron ticks without OOM. */
const SWEEP_BATCH_SIZE = 200;
/** Arbitrary stable 64-bit key for PostgreSQL advisory locking across overlapping cron runs. */
const JOBS_ADVISORY_LOCK_KEY = BigInt("738291046519203847");

/**
 * Review-timeout ladder (Blueprint D.9), part 1: reminders to the creator 3 and 7 days after a
 * submission that hasn't been decided. Each reminder is delivered once (dedupe key).
 */
export async function reviewReminders(now = new Date()) {
  const waiting = await db.solution.findMany({
    where: { status: { in: ["SUBMITTED", "UNDER_REVIEW", "REVISED"] }, lastSubmittedAt: { lte: ago(3, now) } },
    orderBy: { lastSubmittedAt: "asc" },
    take: SWEEP_BATCH_SIZE,
    select: { id: true, lastSubmittedAt: true, problem: { select: { creatorId: true, title: true } }, reviews: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } } },
  });
  const notes: NotifyInput[] = [];
  for (const s of waiting) {
    const since = s.lastSubmittedAt!;
    if (s.reviews[0] && s.reviews[0].createdAt > since) continue; // decided since the last submission
    for (const stage of [3, 7] as const) {
      if (since > ago(stage, now)) continue;
      notes.push({
        userId: s.problem.creatorId,
        type: "review.reminder",
        title: `A solution has waited ${stage} days for your review`,
        body: `a solution to “${s.problem.title}” is waiting for your review. Solvers see how quickly creators respond.`,
        url: `/solutions/${s.id}`,
        email: stage === 7,
        dedupeKey: `review-reminder:${stage}:${s.id}:${since.getTime()}`,
      });
    }
  }
  return notify(notes);
}

/**
 * D.9 part 2: after 30 days without a review the problem becomes STALE. It stays visible,
 * solutions are kept, and waiting solvers are told. A creator reactivation gives 30 more days.
 */
export async function staleProblems(now = new Date()) {
  const candidates = await db.problem.findMany({
    where: {
      status: "UNDER_REVIEW",
      solutions: { some: { status: { in: AWAITING_REVIEW }, lastSubmittedAt: { lte: ago(30, now) } } },
      NOT: { activities: { some: { type: "PROBLEM_REACTIVATED", createdAt: { gte: ago(30, now) } } } },
    },
    orderBy: { lastActivityAt: "asc" },
    take: SWEEP_BATCH_SIZE,
    select: { id: true, title: true },
  });
  if (candidates.length === 0) return 0;
  // Single query instead of per-problem review.count (avoids N+1).
  const recentlyReviewedRows = await db.review.findMany({
    where: { createdAt: { gte: ago(30, now) }, solution: { problemId: { in: candidates.map((c) => c.id) } } },
    select: { solution: { select: { problemId: true } } },
  });
  const recentlyReviewedIds = new Set(recentlyReviewedRows.map((r) => r.solution.problemId));
  let marked = 0;
  for (const p of candidates) {
    if (recentlyReviewedIds.has(p.id)) continue;
    const solvers = await db.$transaction(async (tx) => {
      const updated = await tx.problem.updateMany({ where: { id: p.id, status: "UNDER_REVIEW" }, data: { status: "STALE", staleAt: now } });
      if (updated.count !== 1) return [];
      await tx.problemActivity.create({ data: { problemId: p.id, actorId: null, type: "PROBLEM_STALE" } });
      return tx.solution.findMany({ where: { problemId: p.id, status: { in: AWAITING_REVIEW } }, select: { id: true, solverId: true } });
    });
    if (solvers.length) marked++;
    await notify(
      solvers.map((s) => ({
        userId: s.solverId,
        type: "problem.stale",
        title: `“${p.title}” is marked stale`,
        body: "the creator hasn't reviewed solutions for 30 days. Your solution is kept, and this counts in the creator's track record.",
        url: `/solutions/${s.id}`,
        email: true,
        dedupeKey: `stale:${p.id}:${s.id}:${now.toISOString().slice(0, 10)}`,
      })),
    );
  }
  return marked;
}

/**
 * D.4 inactivity: a reminder after 14 days without activity on an attempt (the 21-day "inactive"
 * rule is computed live). Also returns problems to Open when their last active worker lapsed.
 */
export async function inactivity(now = new Date()) {
  const lapsing = await db.workspaceParticipant.findMany({
    where: { kind: "WORKING", leftAt: null, lastActivityAt: { lte: ago(REMINDER_AFTER_DAYS, now), gt: inactiveCutoff(now) } },
    orderBy: { lastActivityAt: "asc" },
    take: SWEEP_BATCH_SIZE,
    select: { id: true, userId: true, lastActivityAt: true, problem: { select: { id: true, title: true, status: true } } },
  });
  const sent = await notify(
    lapsing
      .filter((p) => ["OPEN", "IN_PROGRESS", "UNDER_REVIEW", "STALE"].includes(p.problem.status))
      .map((p) => ({
        userId: p.userId,
        type: "participation.reminder",
        title: `Still working on “${p.problem.title}”?`,
        body: "you haven't posted or saved anything for two weeks. Comment, save your draft or tap “I'm still working”, or stop working so others know.",
        url: `/problems/${p.problem.id}`,
        dedupeKey: `inactivity:${p.id}:${p.lastActivityAt.getTime()}`,
      })),
  );
  // Only refresh IN_PROGRESS problems that have NO active worker (avoids scanning every active problem).
  const staleInProgress = await db.problem.findMany({
    where: {
      status: "IN_PROGRESS",
      NOT: {
        participants: {
          some: { kind: "WORKING", leftAt: null, lastActivityAt: { gte: inactiveCutoff(now) } },
        },
      },
    },
    take: SWEEP_BATCH_SIZE,
    select: { id: true },
  });
  for (const p of staleInProgress) await db.$transaction((tx) => refreshProblemCounters(tx, p.id, false));
  return sent;
}

/** D.10: an appeal not answered within 7 days is "Unanswered"; the rejection stands and it counts in the track record. */
export async function unansweredAppeals(now = new Date()) {
  const due = await db.appeal.findMany({
    where: { status: "OPEN", dueAt: { lt: now } },
    orderBy: { dueAt: "asc" },
    take: SWEEP_BATCH_SIZE,
    select: { id: true, solution: { select: { id: true, status: true, problemId: true, solverId: true, problem: { select: { title: true } } } } },
  });
  for (const a of due) {
    await db.$transaction(async (tx) => {
      await tx.appeal.update({ where: { id: a.id }, data: { status: "UNANSWERED" } });
      if (a.solution.status === "APPEALED") {
        await transition(tx, a.solution, "REJECTED", null, "The appeal was not answered within 7 days.");
        await refreshReviewState(tx, a.solution.problemId);
      }
    });
    await notify({
      userId: a.solution.solverId,
      type: "appeal.unanswered",
      title: "Your appeal went unanswered",
      body: `the creator of “${a.solution.problem.title}” didn't respond within 7 days. The rejection stands, and the missed response is recorded.`,
      url: `/solutions/${a.solution.id}`,
      email: true,
      dedupeKey: `appeal-unanswered:${a.id}`,
    });
  }
  return due.length;
}

export type JobSweepResult = { ok: true; count: number; durationMs: number } | { ok: false; error: string; durationMs: number };

async function runStep(name: string, fn: () => Promise<number>): Promise<JobSweepResult> {
  const started = Date.now();
  try {
    const count = await fn();
    return { ok: true, count, durationMs: Date.now() - started };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[jobs] ${name} failed:`, err);
    return { ok: false, error: message, durationMs: Date.now() - started };
  }
}

/**
 * Runs every sweep independently under a session-scoped Postgres advisory lock held on a single
 * dedicated pg.Client (never pooled across connections) so overlapping cron runs never collide
 * and the lock can never leak onto another pooled connection.
 */
export async function runAllJobs(now = new Date()) {
  const lockClient = new Client({ connectionString: env.DATABASE_URL });
  let locked = false;
  await lockClient.connect();
  try {
    const lockRes = await lockClient.query<{ locked: boolean }>(
      "SELECT pg_try_advisory_lock($1::bigint) AS locked",
      [JOBS_ADVISORY_LOCK_KEY.toString()],
    );
    locked = Boolean(lockRes.rows[0]?.locked);
    if (!locked) {
      return {
        reviewReminders: 0,
        staleProblems: 0,
        inactivityReminders: 0,
        unansweredAppeals: 0,
        ok: true,
        skipped: true as const,
        steps: {},
      };
    }

    const [reviewRemindersRes, staleProblemsRes, inactivityRes, unansweredAppealsRes] = await Promise.all([
      runStep("reviewReminders", () => reviewReminders(now)),
      runStep("staleProblems", () => staleProblems(now)),
      runStep("inactivityReminders", () => inactivity(now)),
      runStep("unansweredAppeals", () => unansweredAppeals(now)),
    ]);
    return {
      reviewReminders: reviewRemindersRes.ok ? reviewRemindersRes.count : 0,
      staleProblems: staleProblemsRes.ok ? staleProblemsRes.count : 0,
      inactivityReminders: inactivityRes.ok ? inactivityRes.count : 0,
      unansweredAppeals: unansweredAppealsRes.ok ? unansweredAppealsRes.count : 0,
      ok: reviewRemindersRes.ok && staleProblemsRes.ok && inactivityRes.ok && unansweredAppealsRes.ok,
      skipped: false as const,
      steps: {
        reviewReminders: reviewRemindersRes,
        staleProblems: staleProblemsRes,
        inactivityReminders: inactivityRes,
        unansweredAppeals: unansweredAppealsRes,
      },
    };
  } finally {
    if (locked) {
      await lockClient
        .query("SELECT pg_advisory_unlock($1::bigint)", [JOBS_ADVISORY_LOCK_KEY.toString()])
        .catch((err) => {
          console.error("[jobs] failed to release advisory lock:", err);
        });
    }
    await lockClient.end().catch(() => {});
  }
}
