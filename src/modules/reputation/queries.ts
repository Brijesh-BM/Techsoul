import "server-only";
import { db } from "@/lib/db";
import { badgesFor, median, nextTier, reliability, tierFor } from "./rules";

/** Total reputation (sum of the ledger, E.7). */
export async function reputationOf(userId: string): Promise<number> {
  const r = await db.reputationEvent.aggregate({ where: { userId }, _sum: { amount: true } });
  return r._sum.amount ?? 0;
}

/**
 * Everything the profile shows about a user's standing (Blueprint E.7, D.13): reputation, tier,
 * progress, badges, reliability, and the portfolio of accepted solutions.
 */
export async function getReputationProfile(userId: string) {
  const [points, accepted, attempts, pinned, reviews] = await Promise.all([
    reputationOf(userId),
    db.solution.findMany({
      // Removed by moderation or on a private problem: not shown as a public achievement.
      where: { solverId: userId, status: "ACCEPTED", removedAt: null, problem: { visibility: "PUBLIC" } },
      orderBy: { acceptedAt: "desc" },
      select: {
        id: true,
        acceptedAt: true,
        isPublished: true,
        problem: { select: { id: true, title: true, domain: { select: { id: true, name: true } } } },
        versions: { where: { submittedAt: { not: null } }, orderBy: { number: "desc" }, take: 1, select: { title: true, summary: true } },
      },
    }),
    db.workspaceParticipant.findMany({
      where: { userId, startedAt: { not: null } },
      orderBy: { startedAt: "desc" },
      take: 15,
      select: { problemId: true },
    }),
    db.clarification.count({ where: { unpinnedAt: null, comment: { authorId: userId }, NOT: { pinnedById: userId } } }),
    db.$queryRaw<{ days: number }[]>`
      SELECT EXTRACT(EPOCH FROM (MIN(r."createdAt") - s."firstSubmittedAt")) / 86400.0 AS days
      FROM solutions s JOIN problems p ON p.id = s."problemId" JOIN reviews r ON r."solutionId" = s.id
      WHERE p."creatorId" = ${userId} AND s."firstSubmittedAt" IS NOT NULL
      GROUP BY s.id, s."firstSubmittedAt"`,
  ]);

  const submittedOn = attempts.length
    ? new Set(
        (await db.solution.findMany({
          where: { solverId: userId, problemId: { in: attempts.map((a) => a.problemId) }, firstSubmittedAt: { not: null } },
          select: { problemId: true },
        })).map((s) => s.problemId),
      )
    : new Set<string>();
  const rel = reliability(attempts.map((a) => submittedOn.has(a.problemId)));

  const byDomain = new Map<string, number>();
  for (const a of accepted) byDomain.set(a.problem.domain.id, (byDomain.get(a.problem.domain.id) ?? 0) + 1);
  const reviewDays = reviews.map((r) => Number(r.days)).filter((d) => d >= 0);
  const medianReviewDays = median(reviewDays);

  return {
    points,
    tier: tierFor(points, accepted.length, byDomain.size),
    next: nextTier(points, accepted.length, byDomain.size),
    reliability: rel,
    attempts: attempts.length,
    badges: badgesFor({
      accepted: accepted.length,
      maxAcceptedInOneDomain: Math.max(0, ...byDomain.values()),
      reliability: rel,
      attempts: attempts.length,
      medianReviewDays,
      reviewsGiven: reviewDays.length,
      pinnedClarifications: pinned,
    }),
    portfolio: accepted.map((a) => ({
      id: a.id,
      acceptedAt: a.acceptedAt,
      isPublished: a.isPublished,
      problem: a.problem,
      title: a.versions[0]?.title ?? "Accepted solution",
      summary: a.versions[0]?.summary ?? "",
    })),
  };
}

export type ReputationProfile = Awaited<ReturnType<typeof getReputationProfile>>;
