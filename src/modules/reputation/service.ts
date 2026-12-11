import "server-only";
import type { Prisma } from "@/generated/prisma/client";

export type Award = { userId: string; amount: number; reason: string; sourceType: string; sourceId: string };

/**
 * Add reputation (Blueprint E.7). Idempotent: the same award for the same source is stored
 * once, however often the action runs. Runs inside the caller's transaction.
 */
export async function awardReputation(tx: Prisma.TransactionClient, awards: Award[]) {
  if (awards.length === 0) return;
  await tx.reputationEvent.createMany({ data: awards, skipDuplicates: true });
}
