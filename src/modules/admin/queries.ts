import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ProblemStatus, ReportStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { describeTarget } from "@/modules/moderation/service";

type Num = { v: number | null };
const one = async (q: Promise<Num[]>) => {
  const r = (await q)[0]?.v;
  return r === null || r === undefined ? null : Number(r);
};

/**
 * Platform health metrics (Blueprint C15), computed from real activity. Times are medians in
 * days; rates are percentages. Null when there isn't enough data yet. Negative durations (clock or
 * imported-data errors) are ignored rather than distorting the medians.
 */
export async function platformMetrics() {
  const [timeToParticipant, timeToSolution, solvedIn14, acceptance, timeToReview, resolvedIn30, weeklySolvers, appealsPer100] = await Promise.all([
    one(db.$queryRaw<Num[]>`
      SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY d) AS v FROM (
        SELECT EXTRACT(EPOCH FROM (MIN(wp."startedAt") - p."publishedAt")) / 86400.0 AS d
        FROM problems p JOIN workspace_participants wp ON wp."problemId" = p.id AND wp."startedAt" IS NOT NULL
        WHERE p."publishedAt" IS NOT NULL GROUP BY p.id, p."publishedAt") x WHERE d >= 0`),
    one(db.$queryRaw<Num[]>`
      SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY d) AS v FROM (
        SELECT EXTRACT(EPOCH FROM (MIN(s."firstSubmittedAt") - p."publishedAt")) / 86400.0 AS d
        FROM problems p JOIN solutions s ON s."problemId" = p.id AND s."firstSubmittedAt" IS NOT NULL
        WHERE p."publishedAt" IS NOT NULL GROUP BY p.id, p."publishedAt") x WHERE d >= 0`),
    one(db.$queryRaw<Num[]>`
      SELECT 100.0 * COUNT(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM solutions s WHERE s."problemId" = p.id AND s."firstSubmittedAt" <= p."publishedAt" + interval '14 days'))
        / NULLIF(COUNT(*), 0) AS v
      FROM problems p WHERE p."publishedAt" <= now() - interval '14 days'`),
    one(db.$queryRaw<Num[]>`
      SELECT 100.0 * COUNT(*) FILTER (WHERE decision = 'ACCEPT') / NULLIF(COUNT(*) FILTER (WHERE decision IN ('ACCEPT', 'REJECT')), 0) AS v FROM reviews`),
    one(db.$queryRaw<Num[]>`
      SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY d) AS v FROM (
        SELECT EXTRACT(EPOCH FROM (MIN(r."createdAt") - s."firstSubmittedAt")) / 86400.0 AS d
        FROM solutions s JOIN reviews r ON r."solutionId" = s.id GROUP BY s.id, s."firstSubmittedAt") x WHERE d >= 0`),
    one(db.$queryRaw<Num[]>`
      SELECT 100.0 * COUNT(*) FILTER (WHERE "resolvedAt" <= "publishedAt" + interval '30 days') / NULLIF(COUNT(*), 0) AS v
      FROM problems WHERE "publishedAt" <= now() - interval '30 days'`),
    one(db.$queryRaw<Num[]>`
      SELECT COUNT(DISTINCT u) AS v FROM (
        SELECT "userId" AS u FROM workspace_participants WHERE kind = 'WORKING' AND "lastActivityAt" >= now() - interval '7 days'
        UNION SELECT "solverId" FROM solutions WHERE "updatedAt" >= now() - interval '7 days') x`),
    one(db.$queryRaw<Num[]>`SELECT 100.0 * (SELECT COUNT(*) FROM appeals) / NULLIF((SELECT COUNT(*) FROM reviews), 0) AS v`),
  ]);
  return { timeToParticipant, timeToSolution, solvedIn14, acceptance, timeToReview, resolvedIn30, weeklySolvers, appealsPer100 };
}

/** Basic platform statistics (v1 §17.1). */
export async function platformCounts() {
  const [users, suspended, problemsByStatus, solutions, openReports, pendingProblems, pendingTech] = await Promise.all([
    db.user.count({ where: { status: "ACTIVE" } }),
    db.user.count({ where: { status: "SUSPENDED" } }),
    db.problem.groupBy({ by: ["status"], _count: { _all: true } }),
    db.solution.count({ where: { firstSubmittedAt: { not: null } } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.problem.count({ where: { status: "PENDING_REVIEW" } }),
    db.technology.count({ where: { isApproved: false } }),
  ]);
  return {
    users,
    suspended,
    problems: Object.fromEntries(problemsByStatus.map((g) => [g.status, g._count._all])) as Partial<Record<ProblemStatus, number>>,
    solutions,
    openReports,
    pendingProblems,
    pendingTech,
  };
}

export async function listReports(status: ReportStatus, take = 100) {
  const reports = await db.report.findMany({
    where: { status },
    orderBy: { createdAt: status === "OPEN" ? "asc" : "desc" },
    take,
    include: {
      reporter: { select: { username: true } },
      resolvedBy: { select: { username: true } },
    },
  });
  const targets = await Promise.all(reports.map((r) => describeTarget(r.targetType, r.targetId)));
  return reports.map((r, i) => ({ ...r, target: targets[i] }));
}

export async function listUsers(query: string, take = 50) {
  const q = query.trim().slice(0, 80);
  const where: Prisma.UserWhereInput = q
    ? { OR: [{ usernameKey: { contains: q.toLowerCase() } }, { email: { contains: q.toLowerCase() } }, { profile: { displayName: { contains: q, mode: "insensitive" } } }] }
    : {};
  return db.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true, email: true, username: true, role: true, status: true, trustLevel: true, createdAt: true, lastLoginAt: true,
      emailVerifiedAt: true, suspensionReason: true,
      profile: { select: { displayName: true } },
      _count: { select: { problems: true, solutions: true, reportsFiled: true } },
    },
  });
}

export async function listProblemsForAdmin(query: string, status: ProblemStatus | null, take = 50) {
  const q = query.trim().slice(0, 120);
  return db.problem.findMany({
    where: { ...(status ? { status } : {}), ...(q ? { title: { contains: q, mode: "insensitive" } } : {}) },
    orderBy: { updatedAt: "desc" },
    take,
    select: {
      id: true, title: true, status: true, publishedAt: true, updatedAt: true, solutionCount: true, commentCount: true,
      creator: { select: { username: true } },
      domain: { select: { name: true } },
    },
  });
}

export async function listTaxonomy() {
  const [domains, categories, pendingTech, techCount] = await Promise.all([
    db.domain.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, launchStatus: true, isActive: true, _count: { select: { problems: true } } } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, isActive: true, _count: { select: { problems: true } } } }),
    db.technology.findMany({
      where: { isApproved: false },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, kind: true, createdAt: true, suggestedBy: { select: { username: true } } },
    }),
    db.technology.count({ where: { isApproved: true } }),
  ]);
  return { domains, categories, pendingTech, techCount };
}

/** Moderation history (v1 §17.3): the audit log, newest first, optionally filtered by action prefix. */
export async function listAuditLog(prefix: string, take = 200) {
  const p = prefix.trim().replace(/[^a-z0-9_.]/g, "").slice(0, 60);
  return db.auditLog.findMany({
    where: p ? { action: { startsWith: p } } : {},
    orderBy: { createdAt: "desc" },
    take,
    include: { actor: { select: { username: true } } },
  });
}
