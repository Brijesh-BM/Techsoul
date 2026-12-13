import "server-only";
import { db } from "@/lib/db";
import { codename } from "@/lib/codename";
import { PUBLIC_STATUSES } from "@/modules/problems/constants";

export type SpaceProblem = {
  id: string;
  code: string;
  title: string;
  status: string;
  domain: string;
  domainName: string;
  activity: number;
  solutions: number;
  participants: number;
  tech: string[];
};

/** Every public problem, shaped for the Space view (one star each, grouped by domain). */
export async function listSpaceProblems(limit = 800) {
  const [problems, domains] = await Promise.all([
    db.problem.findMany({
      where: { status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" },
      orderBy: { publishedAt: "desc" },
      take: limit,
      select: {
        id: true,
        title: true,
        status: true,
        participantCount: true,
        solutionCount: true,
        commentCount: true,
        domain: { select: { slug: true, name: true } },
        technologies: { select: { technology: { select: { name: true } } }, take: 4 },
      },
    }),
    db.domain.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);
  const stars: SpaceProblem[] = problems.map((p) => ({
    id: p.id,
    code: codename(p.id),
    title: p.title,
    status: p.status,
    domain: p.domain.slug,
    domainName: p.domain.name,
    activity: p.participantCount + p.solutionCount * 2 + p.commentCount,
    solutions: p.solutionCount,
    participants: p.participantCount,
    tech: p.technologies.map((t) => t.technology.name),
  }));
  return { stars, domains };
}

export type PulseProblem = { id: string; code: string; title: string; status: string; domainName: string };

/** The landing page's live strip and counters: recent public problems and platform totals. */
export async function getLandingPulse() {
  const publicWhere = { status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" as const };
  const [recent, problems, resolved, solutions, domains] = await Promise.all([
    db.problem.findMany({
      where: publicWhere,
      orderBy: { publishedAt: "desc" },
      take: 18,
      select: { id: true, title: true, status: true, domain: { select: { name: true } } },
    }),
    db.problem.count({ where: publicWhere }),
    db.problem.count({ where: { ...publicWhere, status: "RESOLVED" } }),
    db.solution.count({ where: { firstSubmittedAt: { not: null }, problem: publicWhere } }),
    db.domain.count({ where: { isActive: true } }),
  ]);
  const strip: PulseProblem[] = recent.map((p) => ({
    id: p.id,
    code: codename(p.id),
    title: p.title,
    status: p.status,
    domainName: p.domain.name,
  }));
  return { strip, stats: { problems, resolved, solutions, domains } };
}
