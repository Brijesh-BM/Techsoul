import "server-only";
import { db } from "@/lib/db";
import { PUBLIC_STATUSES } from "@/modules/problems/constants";
import { verificationLevel } from "@/modules/verification/rules";
import { buildSkills, type SkillEvidence } from "./rules";

const areaSelect = {
  domain: { select: { name: true } },
  technologies: { select: { technology: { select: { name: true } } } },
} as const;

const areasOf = (p: { domain: { name: string } | null; technologies: { technology: { name: string } }[] }) => [
  ...(p.domain ? [p.domain.name] : []),
  ...p.technologies.map((t) => t.technology.name),
];

/** Accepted solutions and useful contributions, on public problems only. */
export async function getSkillProfile(userId: string) {
  const onPublicProblem = { status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" as const };
  const [solutions, contributions] = await Promise.all([
    db.solution.findMany({
      where: { solverId: userId, status: "ACCEPTED", removedAt: null, problem: onPublicProblem },
      take: 500,
      select: {
        problem: { select: areaSelect },
        versions: {
          where: { submittedAt: { not: null } },
          orderBy: { number: "desc" },
          take: 1,
          select: {
            artifacts: { where: { isEvidence: true }, select: { id: true }, take: 1 },
            assessments: { where: { by: "CREATOR" }, select: { id: true }, take: 1 },
            reviews: { select: { id: true }, take: 1 },
            verifications: { where: { removedAt: null }, select: { kind: true, passed: true } },
          },
        },
      },
    }),
    db.contribution.findMany({
      where: { authorId: userId, usefulAt: { not: null }, removedAt: null, problem: onPublicProblem },
      take: 500,
      select: { problem: { select: areaSelect } },
    }),
  ]);

  const evidence: SkillEvidence[] = [
    ...solutions.map(({ problem, versions: [v] }) => ({
      type: "accepted" as const,
      areas: areasOf(problem),
      level: verificationLevel({
        hasEvidence: Boolean(v?.artifacts.length),
        creatorReviewed: Boolean(v?.assessments.length || v?.reviews.length),
        records: v?.verifications ?? [],
      }),
    })),
    ...contributions.map(({ problem }) => ({ type: "contribution" as const, areas: areasOf(problem) })),
  ];
  return buildSkills(evidence);
}

/** Lightweight public summary for embeddable SVG profile badges. */
export async function getBadgeSummary(username: string) {
  const key = username.trim().toLowerCase();
  if (!key || key.length > 40) return null;
  const user = await db.user.findUnique({
    where: { usernameKey: key, status: "ACTIVE" },
    select: { id: true, username: true },
  });
  if (!user) return null;

  const [accepted, verifiedRuns] = await Promise.all([
    db.solution.count({
      where: {
        solverId: user.id,
        status: "ACCEPTED",
        removedAt: null,
        problem: { status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" },
      },
    }),
    // Count distinct solutions (not individual versions) with at least one passing controlled test.
    db.solution.count({
      where: {
        solverId: user.id,
        removedAt: null,
        problem: { status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" },
        versions: {
          some: {
            verifications: {
              some: { kind: "CONTROLLED_TEST", passed: true, removedAt: null },
            },
          },
        },
      },
    }),
  ]);
  return { username: user.username, accepted, verifiedRuns };
}
