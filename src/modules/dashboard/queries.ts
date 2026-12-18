import "server-only";
import { db } from "@/lib/db";
import { loadCards } from "@/modules/discovery/search";
import { ACTIVE_STATUSES, PUBLIC_STATUSES } from "@/modules/problems/constants";
import { AWAITING_REVIEW } from "@/modules/solutions/service";
import { inactiveCutoff } from "@/modules/workspace/rules";

/** What needs the user's attention now (Home, v1 §5.2). */
export async function attentionCounts(userId: string) {
  const [toReview, changesRequested, drafts, unread] = await Promise.all([
    db.solution.count({ where: { status: { in: AWAITING_REVIEW }, problem: { creatorId: userId } } }),
    db.solution.count({ where: { solverId: userId, status: "CHANGES_REQUESTED" } }),
    db.solution.count({ where: { solverId: userId, status: "DRAFT" } }),
    db.notification.count({ where: { userId, readAt: null } }),
  ]);
  return { toReview, changesRequested, drafts, unread };
}

/** "My ongoing work" (D.3): problems the user is actively working on, with their solution state. */
export async function ongoingWork(userId: string) {
  const rows = await db.workspaceParticipant.findMany({
    where: { userId, kind: "WORKING", leftAt: null, lastActivityAt: { gte: inactiveCutoff() }, problem: { status: { in: ACTIVE_STATUSES } } },
    orderBy: { lastActivityAt: "desc" },
    take: 8,
    select: {
      etaAt: true,
      problem: { select: { id: true, title: true, status: true, solutions: { where: { solverId: userId }, select: { id: true, status: true } } } },
    },
  });
  return rows.map((r) => ({ ...r.problem, etaAt: r.etaAt, solution: r.problem.solutions[0] ?? null }));
}

/**
 * "Matching your skills" (D.3): open problems in the user's domains or technologies that they
 * didn't create and aren't already working on. Newest first.
 */
export async function matchingProblems(userId: string, take = 5) {
  const [domains, techs] = await Promise.all([
    db.userDomain.findMany({ where: { userId }, select: { domainId: true } }),
    db.userTechnology.findMany({ where: { userId }, select: { technologyId: true } }),
  ]);
  if (domains.length === 0 && techs.length === 0) return { configured: false, items: [] };
  const rows = await db.problem.findMany({
    where: {
      status: { in: ["OPEN", "IN_PROGRESS"] },
      visibility: "PUBLIC",
      creatorId: { not: userId },
      participants: { none: { userId, leftAt: null, kind: "WORKING" } },
      OR: [
        { domainId: { in: domains.map((d) => d.domainId) } },
        { technologies: { some: { technologyId: { in: techs.map((t) => t.technologyId) } } } },
      ],
    },
    orderBy: { publishedAt: "desc" },
    take,
    select: { id: true },
  });
  return { configured: true, items: await loadCards(rows.map((r) => r.id), userId) };
}

/** "Recently active" (D.3): public active problems with the latest activity. */
export async function recentlyActive(userId: string | null, take = 5) {
  const rows = await db.problem.findMany({
    where: { status: { in: ACTIVE_STATUSES }, visibility: "PUBLIC" },
    orderBy: { lastActivityAt: "desc" },
    take,
    select: { id: true },
  });
  return loadCards(rows.map((r) => r.id), userId);
}

/** My Problems: solutions waiting for review per problem (v1 §5.4 review queue). */
export async function reviewQueue(creatorId: string): Promise<Map<string, number>> {
  const rows = await db.solution.groupBy({
    by: ["problemId"],
    where: { status: { in: AWAITING_REVIEW }, problem: { creatorId } },
    _count: { _all: true },
  });
  return new Map(rows.map((r) => [r.problemId, r._count._all]));
}

// ── Community (v1 §16.2): connected to real problem-solving activity ──

export async function communityOverview() {
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const [discussions, resolved, topics, contributors] = await Promise.all([
    db.comment.findMany({
      where: { parentId: null, deletedAt: null, removedAt: null, problem: { status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        kind: true,
        body: true,
        createdAt: true,
        author: { select: { username: true, profile: { select: { displayName: true, avatarKey: true } } } },
        problem: { select: { id: true, title: true } },
        _count: { select: { replies: true } },
      },
    }),
    db.problem.findMany({
      where: { status: "RESOLVED", visibility: "PUBLIC" },
      orderBy: { resolvedAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        resolvedAt: true,
        domain: { select: { name: true } },
        solutions: {
          where: { status: "ACCEPTED", removedAt: null },
          take: 1,
          select: { solver: { select: { username: true, profile: { select: { displayName: true } } } } },
        },
      },
    }),
    db.$queryRaw<{ slug: string; name: string; problems: bigint }[]>`
      SELECT t.slug, t.name, COUNT(*) AS problems
      FROM problem_technologies pt JOIN technologies t ON t.id = pt."technologyId" JOIN problems p ON p.id = pt."problemId"
      WHERE p.status::text = ANY(${PUBLIC_STATUSES as string[]}) AND p."lastActivityAt" >= ${since}
      GROUP BY t.slug, t.name ORDER BY problems DESC, t.name LIMIT 12`,
    db.$queryRaw<{ userId: string; points: bigint }[]>`
      SELECT "userId", SUM(amount) AS points FROM reputation_events
      WHERE "createdAt" >= ${since} GROUP BY "userId" HAVING SUM(amount) > 0 ORDER BY points DESC LIMIT 8`,
  ]);
  const people = contributors.length
    ? await db.user.findMany({
        where: { id: { in: contributors.map((c) => c.userId) }, status: "ACTIVE" },
        select: { id: true, username: true, profile: { select: { displayName: true, avatarKey: true, headline: true } } },
      })
    : [];
  const byId = new Map(people.map((p) => [p.id, p]));
  return {
    discussions,
    resolved,
    topics: topics.map((t) => ({ ...t, problems: Number(t.problems) })),
    contributors: contributors.flatMap((c) => (byId.has(c.userId) ? [{ ...byId.get(c.userId)!, points: Number(c.points) }] : [])),
  };
}
