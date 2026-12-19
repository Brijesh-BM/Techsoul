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
