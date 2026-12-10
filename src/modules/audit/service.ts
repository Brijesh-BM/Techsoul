import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export type AuditEntry = {
  /** Acting user's id; omit for system actions (jobs, seeds). */
  actorId?: string | null;
  /** Dotted action name: "<module>.<entity>.<verb>", e.g. "moderation.problem.remove". */
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Prisma.InputJsonValue;
};

const ACTION_PATTERN = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/;

/**
 * Append an entry to the audit log (v1 §17.3: administrative actions must be logged).
 * Pass a transaction client to record the entry atomically with the change it describes.
 */
export async function recordAudit(
  entry: AuditEntry,
  client: Pick<Prisma.TransactionClient, "auditLog"> = db,
) {
  if (!ACTION_PATTERN.test(entry.action)) {
    throw new Error(`Invalid audit action "${entry.action}". Use "<module>.<entity>.<verb>".`);
  }
  return client.auditLog.create({
    data: {
      actorId: entry.actorId ?? null,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      metadata: entry.metadata,
    },
  });
}
