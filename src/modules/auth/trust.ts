import "server-only";
import { db } from "@/lib/db";

const DAY = 24 * 3600 * 1000;

/**
 * Blueprint E.8 trust levels:
 *  0 — email not verified
 *  1 — email verified
 *  2 — (1 approved problem or ≥ 50 reputation) and an account at least 7 days old
 *  3 — ≥ 500 reputation and no moderation strikes (content removed)
 * Earned levels never drop automatically (admins can override). Recomputed lazily when it matters.
 */
export async function recomputeTrustLevel(userId: string): Promise<number> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { trustLevel: true, emailVerifiedAt: true, createdAt: true },
  });
  if (!user) return 0;
  if (!user.emailVerifiedAt) return user.trustLevel;

  const [approved, rep, strikes] = await Promise.all([
    db.problem.count({ where: { creatorId: userId, publishedAt: { not: null } } }),
    db.reputationEvent.aggregate({ where: { userId }, _sum: { amount: true } }),
    db.reputationEvent.count({ where: { userId, reason: "CONTENT_REMOVED" } }),
  ]);
  const reputation = rep._sum.amount ?? 0;
  const oldEnough = Date.now() - user.createdAt.getTime() >= 7 * DAY;

  let level = 1;
  if (oldEnough && (approved > 0 || reputation >= 50)) level = 2;
  if (level === 2 && reputation >= 500 && strikes === 0) level = 3;

  const next = Math.max(level, user.trustLevel);
  if (next !== user.trustLevel) await db.user.update({ where: { id: userId }, data: { trustLevel: next } });
  return next;
}

/** Daily problem-publish limits by trust level (E.8). */
export function problemsPerDay(trustLevel: number): number {
  if (trustLevel >= 3) return 20;
  if (trustLevel >= 2) return 10;
  return 2;
}
