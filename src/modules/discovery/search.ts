import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { ProblemStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { ACTIVE_STATUSES, PUBLIC_STATUSES } from "@/modules/problems/constants";
import { PAGE_SIZE, POSTED_DAYS, type ExploreQuery, type StatusFilter } from "./params";
import { describeTrackRecord, type TrackRecord } from "./track-record";

const STATUS_SETS: Record<StatusFilter, ProblemStatus[]> = {
  open: ACTIVE_STATUSES,
  resolved: ["RESOLVED"],
  closed: ["CLOSED"],
  all: PUBLIC_STATUSES,
};

const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/**
 * Explore search (v1 §7.2–7.4). Text matches PostgreSQL full-text search over title, summary
 * and description, or a technology, domain or problem-type name. Only public problems are
 * ever returned (E.6). All values are bound parameters.
 */
export async function searchProblems(query: ExploreQuery, viewerId: string | null) {
  const where: Prisma.Sql[] = [Prisma.sql`p.status::text = ANY(${STATUS_SETS[query.status] as string[]})`, Prisma.sql`p.visibility = 'PUBLIC'`];

  if (query.domain) where.push(Prisma.sql`d.slug = ${query.domain}`);
  if (query.type) where.push(Prisma.sql`c.slug = ${query.type}`);
  if (query.tech) {
    where.push(Prisma.sql`EXISTS (SELECT 1 FROM problem_technologies pt JOIN technologies t ON t.id = pt."technologyId"
      WHERE pt."problemId" = p.id AND t.slug = ${query.tech})`);
  }
  if (query.difficulty) where.push(Prisma.sql`p.difficulty::text = ${query.difficulty}`);
  if (query.effort) where.push(Prisma.sql`p."estimatedEffort"::text = ${query.effort}`);
  if (query.help) where.push(Prisma.sql`p."helpLevel"::text = ${query.help}`);
  if (query.posted) where.push(Prisma.sql`p."publishedAt" >= now() - make_interval(days => ${POSTED_DAYS[query.posted]})`);

  let rank = Prisma.sql`0`;
  if (query.q) {
    const tokens = [...new Set(query.q.toLowerCase().split(/\s+/).filter((t) => t.length >= 2))].slice(0, 8);
    const patterns = tokens.map((t) => `%${likeEscape(t)}%`);
    const nameMatch = patterns.length
      ? Prisma.sql`(
          EXISTS (SELECT 1 FROM problem_technologies pt JOIN technologies t ON t.id = pt."technologyId"
                  WHERE pt."problemId" = p.id AND t.name ILIKE ANY(${patterns}))
          OR d.name ILIKE ANY(${patterns}) OR c.name ILIKE ANY(${patterns}))`
      : Prisma.sql`false`;
    where.push(Prisma.sql`(p."searchVector" @@ websearch_to_tsquery('english', ${query.q}) OR ${nameMatch})`);
    rank = Prisma.sql`ts_rank(p."searchVector", websearch_to_tsquery('english', ${query.q})) + CASE WHEN ${nameMatch} THEN 0.05 ELSE 0 END`;
  }

  const order: Record<ExploreQuery["sort"], Prisma.Sql> = {
    relevance: Prisma.sql`rank DESC, p."publishedAt" DESC`,
    newest: Prisma.sql`p."publishedAt" DESC`,
    // Blueprint D.3 cold-start boost: problems without a solution first, least-attended first.
    needs: Prisma.sql`(p."solutionCount" = 0) DESC, p."participantCount" ASC, p."publishedAt" DESC`,
    active: Prisma.sql`p."lastActivityAt" DESC`,
    discussed: Prisma.sql`p."commentCount" DESC, p."lastActivityAt" DESC`,
    solutions: Prisma.sql`p."solutionCount" DESC, p."publishedAt" DESC`,
    updated: Prisma.sql`p."revisedAt" DESC NULLS LAST, p."publishedAt" DESC`,
  };

  const from = Prisma.sql`FROM problems p JOIN domains d ON d.id = p."domainId" JOIN categories c ON c.id = p."categoryId"
    WHERE ${Prisma.join(where, " AND ")}`;
  const offset = (query.page - 1) * PAGE_SIZE;

  const [rows, [{ total }]] = await Promise.all([
    db.$queryRaw<{ id: string; rank: number }[]>`SELECT p.id, ${rank}::float AS rank ${from}
      ORDER BY ${order[query.sort]}, p.id LIMIT ${PAGE_SIZE} OFFSET ${offset}`,
    db.$queryRaw<{ total: bigint }[]>`SELECT COUNT(*) AS total ${from}`,
  ]);

  const items = await loadCards(rows.map((r) => r.id), viewerId);
  const count = Number(total);
  return { items, total: count, page: query.page, pageCount: Math.max(1, Math.ceil(count / PAGE_SIZE)) };
}

const cardSelect = {
  id: true,
  title: true,
  summary: true,
  status: true,
  difficulty: true,
  estimatedEffort: true,
  helpLevel: true,
  deadlineAt: true,
  publishedAt: true,
  participantCount: true,
  solutionCount: true,
  commentCount: true,
  creatorId: true,
  domain: { select: { name: true, slug: true, icon: true, launchStatus: true } },
  category: { select: { name: true, slug: true } },
  technologies: { select: { technology: { select: { name: true, slug: true } } }, orderBy: { technology: { name: "asc" } }, take: 6 },
  creator: { select: { username: true, profile: { select: { displayName: true, avatarKey: true } } } },
} satisfies Prisma.ProblemSelect;

export type ProblemCardData = Prisma.ProblemGetPayload<{ select: typeof cardSelect }> & {
  bookmarked: boolean;
  trackRecord: TrackRecord;
};

/** Card data for the given ids, in the given order, with bookmark state and creator track record. */
export async function loadCards(ids: string[], viewerId: string | null): Promise<ProblemCardData[]> {
  if (ids.length === 0) return [];
  const problems = await db.problem.findMany({ where: { id: { in: ids } }, select: cardSelect });
  const [bookmarks, records] = await Promise.all([
    viewerId
      ? db.bookmark.findMany({ where: { userId: viewerId, problemId: { in: ids } }, select: { problemId: true } })
      : Promise.resolve([]),
    trackRecords([...new Set(problems.map((p) => p.creatorId))]),
  ]);
  const saved = new Set(bookmarks.map((b) => b.problemId));
  const byId = new Map(problems.map((p) => [p.id, p]));
  return ids.flatMap((id) => {
    const p = byId.get(id);
    return p ? [{ ...p, bookmarked: saved.has(id), trackRecord: records.get(p.creatorId) ?? describeTrackRecord({ published: 1, resolved: 0, closedUnsolved: 0 }) }] : [];
  });
}

/** Creator track records (Blueprint C2) for several creators in one query. */
export async function trackRecords(creatorIds: string[]): Promise<Map<string, TrackRecord>> {
  if (creatorIds.length === 0) return new Map();
  const rows = await db.$queryRaw<{ creatorId: string; published: bigint; resolved: bigint; closedUnsolved: bigint }[]>`
    SELECT "creatorId",
      COUNT(*) FILTER (WHERE "publishedAt" IS NOT NULL AND status <> 'REMOVED') AS published,
      COUNT(*) FILTER (WHERE status = 'RESOLVED') AS resolved,
      COUNT(*) FILTER (WHERE status = 'CLOSED' AND "resolvedSolutionId" IS NULL) AS "closedUnsolved"
    FROM problems WHERE "creatorId" = ANY(${creatorIds}) AND "publishedAt" IS NOT NULL GROUP BY "creatorId"`;
  return new Map(
    rows.map((r) => [
      r.creatorId,
      describeTrackRecord({ published: Number(r.published), resolved: Number(r.resolved), closedUnsolved: Number(r.closedUnsolved) }),
    ]),
  );
}

/**
 * "Needs a first solution" (Blueprint D.3 cold-start boost): open problems nobody has solved yet,
 * longest-waiting first, so they don't sink under newer posts.
 */
export async function problemsNeedingFirstSolution(viewerId: string | null, limit = 3) {
  const rows = await db.problem.findMany({
    where: { status: { in: ["OPEN", "IN_PROGRESS"] }, visibility: "PUBLIC", solutionCount: 0 },
    orderBy: [{ participantCount: "asc" }, { publishedAt: "asc" }],
    select: { id: true },
    take: limit,
  });
  return loadCards(rows.map((r) => r.id), viewerId);
}

/** Filter options: only domains, types and technologies that appear on public problems are worth listing. */
export async function exploreFilterOptions() {
  const [domains, categories, technologies] = await Promise.all([
    db.domain.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
    db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
    db.technology.findMany({
      where: { isApproved: true, problems: { some: { problem: { status: { in: PUBLIC_STATUSES } } } } },
      orderBy: { name: "asc" },
      select: { slug: true, name: true, kind: true },
    }),
  ]);
  return { domains, categories, technologies };
}
