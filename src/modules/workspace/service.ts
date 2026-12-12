import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { PUBLIC_STATUSES } from "@/modules/problems/constants";
import { inactiveCutoff, statusAfterParticipation, WORKSPACE_OPEN_STATUSES } from "./rules";

type Tx = Prisma.TransactionClient;

/** A public problem people can join and discuss, or null. */
export async function getJoinableProblem(problemId: string) {
  if (!problemId || problemId.length > 40) return null;
  return db.problem.findFirst({
    where: { id: problemId, visibility: "PUBLIC", status: { in: WORKSPACE_OPEN_STATUSES } },
    select: { id: true, creatorId: true, status: true, title: true },
  });
}

export async function getPublicProblem(problemId: string) {
  if (!problemId || problemId.length > 40) return null;
  return db.problem.findFirst({
    where: { id: problemId, visibility: "PUBLIC", status: { in: PUBLIC_STATUSES } },
    select: { id: true, creatorId: true, status: true, title: true },
  });
}

/**
 * Recount participants and comments and apply the E.1 participation rule
 * (OPEN ⇄ IN_PROGRESS). Runs inside the transaction that changed them.
 */
export async function refreshProblemCounters(tx: Tx, problemId: string, touch = true) {
  // Sequential on purpose: one transaction = one connection; parallel queries on it are deprecated in pg.
  const problem = await tx.problem.findUniqueOrThrow({ where: { id: problemId }, select: { status: true } });
  const participantCount = await tx.workspaceParticipant.count({ where: { problemId, leftAt: null } });
  const activeWorkers = await tx.workspaceParticipant.count({
    where: { problemId, leftAt: null, kind: "WORKING", lastActivityAt: { gte: inactiveCutoff() } },
  });
  const commentCount = await tx.comment.count({ where: { problemId, deletedAt: null, removedAt: null } });
  await tx.problem.update({
    where: { id: problemId },
    data: {
      participantCount,
      commentCount,
      status: statusAfterParticipation(problem.status, activeWorkers),
      ...(touch ? { lastActivityAt: new Date() } : {}),
    },
  });
}

/** Any comment by a participant keeps their attempt active (D.4 inactivity rule). */
export async function touchParticipant(tx: Tx, problemId: string, userId: string) {
  await tx.workspaceParticipant.updateMany({
    where: { problemId, userId, leftAt: null },
    data: { lastActivityAt: new Date() },
  });
}
