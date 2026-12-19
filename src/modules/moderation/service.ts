import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ReportTargetType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { PUBLIC_STATUSES } from "@/modules/problems/constants";
import { RUNNER_USERNAME } from "@/modules/runner/constants";
import { excerpt } from "@/modules/workspace/rules";

export type TargetSummary = { exists: boolean; title: string; url: string; authorId: string | null; removed: boolean };

/** What a report points at, for the report queue and for acting on it. */
export async function describeTarget(type: ReportTargetType, id: string): Promise<TargetSummary> {
  const missing: TargetSummary = { exists: false, title: "Deleted content", url: "#", authorId: null, removed: false };
  if (!id || id.length > 40) return missing;
  if (type === "PROBLEM") {
    const p = await db.problem.findUnique({ where: { id }, select: { title: true, creatorId: true, status: true } });
    return p ? { exists: true, title: p.title || "Untitled problem", url: `/problems/${id}`, authorId: p.creatorId, removed: p.status === "REMOVED" } : missing;
  }
  if (type === "SOLUTION") {
    const s = await db.solution.findUnique({
      where: { id },
      select: { solverId: true, removedAt: true, versions: { orderBy: { number: "desc" }, take: 1, select: { title: true } } },
    });
    return s ? { exists: true, title: s.versions[0]?.title || "Solution", url: `/solutions/${id}`, authorId: s.solverId, removed: Boolean(s.removedAt) } : missing;
  }
  if (type === "COMMENT") {
    const c = await db.comment.findUnique({ where: { id }, select: { body: true, authorId: true, problemId: true, removedAt: true, deletedAt: true } });
    return c
      ? { exists: true, title: c.deletedAt ? "Deleted comment" : `“${excerpt(c.body, 100)}”`, url: `/problems/${c.problemId}?tab=discussion#comment-${id}`, authorId: c.authorId, removed: Boolean(c.removedAt) }
      : missing;
  }
  if (type === "CONTRIBUTION") {
    const c = await db.contribution.findUnique({ where: { id }, select: { title: true, authorId: true, problemId: true, removedAt: true } });
    return c ? { exists: true, title: c.title, url: `/problems/${c.problemId}?tab=investigation`, authorId: c.authorId, removed: Boolean(c.removedAt) } : missing;
  }
  if (type === "VERIFICATION") {
    const r = await db.verificationRecord.findUnique({
      where: { id },
      select: { method: true, verifierId: true, removedAt: true, version: { select: { solutionId: true } } },
    });
    return r
      ? { exists: true, title: `“${excerpt(r.method, 100)}”`, url: `/solutions/${r.version.solutionId}`, authorId: r.verifierId, removed: Boolean(r.removedAt) }
      : missing;
  }
  const u = await db.user.findUnique({ where: { id }, select: { username: true, status: true } });
  return u ? { exists: true, title: `@${u.username}`, url: `/u/${u.username}`, authorId: id, removed: u.status === "SUSPENDED" } : missing;
}

/** Whether the reporter can see the target at all (you can only report what you can see). */
export async function canReport(type: ReportTargetType, id: string, reporterId: string): Promise<boolean> {
  if (type === "PROBLEM") return (await db.problem.count({ where: { id, status: { in: PUBLIC_STATUSES } } })) > 0;
  if (type === "COMMENT") return (await db.comment.count({ where: { id, deletedAt: null, removedAt: null, problem: { status: { in: PUBLIC_STATUSES } } } })) > 0;
  if (type === "CONTRIBUTION") {
    return (await db.contribution.count({ where: { id, removedAt: null, problem: { status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" } } })) > 0;
  }
  if (type === "USER") return id !== reporterId && (await db.user.count({ where: { id, status: "ACTIVE" } })) > 0;
  // A check is visible to whoever can see its solution; system runner records cannot be user-reported.
  let solutionId: string | undefined = id;
  if (type === "VERIFICATION") {
    const rec = await db.verificationRecord.findFirst({
      where: { id, removedAt: null },
      select: { verifier: { select: { usernameKey: true } }, version: { select: { solutionId: true } } },
    });
    if (!rec || rec.verifier.usernameKey === RUNNER_USERNAME) return false;
    solutionId = rec.version.solutionId;
  }
  if (!solutionId) return false;
  if (type === "VERIFICATION") {
    const own = await db.solution.count({ where: { id: solutionId, solverId: reporterId } });
    if (own) return true;
  }
  const s = await db.solution.findUnique({ where: { id: solutionId }, select: { solverId: true, isPublished: true, firstSubmittedAt: true, problem: { select: { creatorId: true } } } });
  return Boolean(s && s.firstSubmittedAt && (s.isPublished || s.problem.creatorId === reporterId));
}

/** Suspend: status SUSPENDED and every session ended, so it takes effect immediately (C13). */
export async function suspendUser(tx: Prisma.TransactionClient, userId: string, reason: string) {
  await tx.user.update({ where: { id: userId }, data: { status: "SUSPENDED", suspendedAt: new Date(), suspensionReason: reason.slice(0, 500) } });
  await tx.session.deleteMany({ where: { userId } });
}
