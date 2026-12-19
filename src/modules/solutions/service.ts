import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SolutionStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { recordAudit } from "@/modules/audit/service";
import type { CurrentUser } from "@/modules/auth/dal";
import { canViewProblem } from "@/modules/problems/access";
import { canTransition, SUBMITTED_STATUSES } from "./rules";

type Tx = Prisma.TransactionClient;

export const isStaff = (u: CurrentUser | null) => u?.role === "MODERATOR" || u?.role === "ADMIN";

export const solutionDetailInclude = {
  problem: {
    select: {
      id: true,
      title: true,
      status: true,
      creatorId: true,
      visibility: true,
      helpLevel: true,
      currentRevision: true,
      deadlineAt: true,
      criteria: { orderBy: { order: "asc" }, select: { id: true, text: true, required: true } },
      creator: { select: { username: true, profile: { select: { displayName: true } } } },
    },
  },
  solver: { select: { id: true, username: true, profile: { select: { displayName: true, avatarKey: true } } } },
  versions: {
    orderBy: { number: "desc" },
    include: {
      license: true,
      artifacts: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        include: { file: { select: { id: true, originalName: true, extension: true, size: true, scanStatus: true } } },
      },
      assessments: { orderBy: { criterionIndex: "asc" } },
      reviews: { select: { id: true } },
      verifications: {
        where: { removedAt: null },
        orderBy: { createdAt: "asc" },
        include: { verifier: { select: { username: true, profile: { select: { displayName: true } } } } },
      },
    },
  },
  events: {
    orderBy: { createdAt: "asc" },
    include: { actor: { select: { username: true, profile: { select: { displayName: true } } } } },
  },
  reviews: { orderBy: { createdAt: "desc" }, include: { version: { select: { number: true } } } },
  appeal: true,
} satisfies Prisma.SolutionInclude;

export type SolutionDetail = Prisma.SolutionGetPayload<{ include: typeof solutionDetailInclude }>;

/**
 * Sealed visibility (Blueprint E.6): contents only for the solver, the problem creator and staff
 * (moderation), or everyone once the solver published it. Drafts are the solver's alone.
 */
export async function getSolutionForViewer(id: string, viewer: CurrentUser | null) {
  if (!id || id.length > 40) return null;
  const solution = await db.solution.findUnique({ where: { id }, include: solutionDetailInclude });
  if (!solution) return null;
  const isSolver = viewer?.id === solution.solverId;
  const isCreator = viewer?.id === solution.problem.creatorId;
  const neverSubmitted = solution.status === "DRAFT" || (solution.status === "WITHDRAWN" && !solution.firstSubmittedAt);
  const removed = Boolean(solution.removedAt);
  // Removed by moderation: only the solver (with a notice) and staff can still open it.
  const published = solution.isPublished && canViewProblem(solution.problem, viewer);
  const visible = isSolver || (!neverSubmitted && (isStaff(viewer) || (!removed && (isCreator || published))));
  if (!visible) return null;
  // Others never see an unsubmitted draft version.
  const versions = isSolver ? solution.versions : solution.versions.filter((v) => v.submittedAt);
  const staffOnly = isStaff(viewer) && !isSolver && !isCreator && !(solution.isPublished && !removed);
  // E.6: staff may open sealed solutions for moderation — every such view is audited.
  if (staffOnly) await recordAudit({ actorId: viewer!.id, action: "moderation.solution.view", targetType: "Solution", targetId: solution.id });
  return { ...solution, versions, isSolver, isCreator, viewerIsStaff: isStaff(viewer) && !isSolver && !isCreator };
}

export type SolutionView = NonNullable<Awaited<ReturnType<typeof getSolutionForViewer>>>;

/** Change status per E.2 and record the event. Throws on an illegal transition. */
export async function transition(
  tx: Tx,
  solution: { id: string; status: SolutionStatus },
  to: SolutionStatus,
  actorId: string | null,
  note?: string | null,
  extra: Prisma.SolutionUpdateInput = {},
) {
  if (!canTransition(solution.status, to)) throw new Error(`Illegal solution transition ${solution.status} → ${to}`);
  const updated = await tx.solution.updateMany({ where: { id: solution.id, status: solution.status }, data: { status: to } });
  if (updated.count !== 1) throw new Error("The solution changed meanwhile. Reload and try again.");
  if (Object.keys(extra).length) await tx.solution.update({ where: { id: solution.id }, data: extra });
  await tx.solutionStatusEvent.create({ data: { solutionId: solution.id, from: solution.status, to, actorId, note: note ?? null } });
}

/** Keep the problem's solution counter exact (cards, "most solutions", "needs solutions"). */
export async function refreshSolutionCount(tx: Tx, problemId: string) {
  const solutionCount = await tx.solution.count({ where: { problemId, status: { in: SUBMITTED_STATUSES }, removedAt: null } });
  await tx.problem.update({ where: { id: problemId }, data: { solutionCount } });
}

/** Bytes stored by a version's uploaded artifacts (E.9: 100 MB per version). */
export async function versionBytes(versionId: string, client: Tx = db): Promise<number> {
  const r = await client.fileObject.aggregate({ where: { solutionArtifacts: { some: { versionId } } }, _sum: { size: true } });
  return r._sum.size ?? 0;
}

/** The solver's editable (unsubmitted) current version, with the solution, or null. */
export async function getEditableVersion(solutionId: string, solverId: string, client: Tx = db) {
  if (!solutionId || solutionId.length > 40) return null;
  const solution = await client.solution.findFirst({
    where: { id: solutionId, solverId },
    include: {
      problem: { select: { id: true, status: true, creatorId: true, helpLevel: true, currentRevision: true, deadlineAt: true, title: true, criteria: { orderBy: { order: "asc" }, select: { id: true, text: true, required: true } } } },
      versions: {
        orderBy: { number: "desc" },
        take: 1,
        include: {
          artifacts: {
            orderBy: [{ order: "asc" }, { createdAt: "asc" }],
            include: { file: { select: { id: true, originalName: true, extension: true, size: true } } },
          },
          assessments: { where: { by: "SOLVER" }, orderBy: { criterionIndex: "asc" } },
        },
      },
    },
  });
  const version = solution?.versions[0];
  if (!solution || !version || version.submittedAt) return null;
  if (solution.status !== "DRAFT" && solution.status !== "CHANGES_REQUESTED") return null;
  return { solution, version };
}

export type EditableSolution = NonNullable<Awaited<ReturnType<typeof getEditableVersion>>>;

/** Solutions waiting on the creator (D.9 clock, E.1 "under review"). */
export const AWAITING_REVIEW: SolutionStatus[] = ["SUBMITTED", "UNDER_REVIEW", "REVISED", "APPEALED"];

/**
 * E.1: a problem is Under review while any solution waits for the creator. When none waits
 * any more (and nothing was accepted), it returns to In progress — or Open if nobody is working.
 */
export async function refreshReviewState(tx: Tx, problemId: string) {
  const problem = await tx.problem.findUniqueOrThrow({ where: { id: problemId }, select: { status: true } });
  const waiting = await tx.solution.count({ where: { problemId, status: { in: AWAITING_REVIEW }, removedAt: null } });
  if (waiting > 0 && (problem.status === "OPEN" || problem.status === "IN_PROGRESS")) {
    await tx.problem.update({ where: { id: problemId }, data: { status: "UNDER_REVIEW" } });
  } else if (waiting === 0 && problem.status === "UNDER_REVIEW") {
    const workers = await tx.workspaceParticipant.count({
      where: { problemId, kind: "WORKING", leftAt: null, lastActivityAt: { gte: new Date(Date.now() - 21 * 24 * 3600 * 1000) } },
    });
    await tx.problem.update({ where: { id: problemId }, data: { status: workers > 0 ? "IN_PROGRESS" : "OPEN" } });
  }
}

/** Serialises changes to one solution until the transaction ends. */
export async function lockSolution(tx: Tx, solutionId: string) {
  await tx.$queryRaw`SELECT id FROM solutions WHERE id = ${solutionId} FOR UPDATE`;
}

/**
 * The only way to change a draft. Locks the solution, then re-reads it, so saving, uploading,
 * removing and submitting can't interleave and a submitted version never changes again.
 * Returns null when there is no editable version (any more).
 */
export async function withEditableVersion<T>(solutionId: string, solverId: string, change: (tx: Tx, found: EditableSolution) => Promise<T>): Promise<T | null> {
  return db.$transaction(async (tx) => {
    await lockSolution(tx, solutionId);
    const found = await getEditableVersion(solutionId, solverId, tx);
    return found ? change(tx, found) : null;
  });
}

/** Record an uploaded file as an artifact of a draft version (the bytes are already stored). */
export async function createFileArtifact(
  tx: Tx,
  versionId: string,
  order: number,
  ownerId: string,
  meta: { family: Prisma.SolutionArtifactCreateInput["family"]; label: string; isEvidence: boolean; criterionIds: string[] },
  stored: { key: string; originalName: string; extension: string; mimeType: string; size: number; sha256: string },
) {
  return tx.solutionArtifact.create({
    data: {
      version: { connect: { id: versionId } },
      family: meta.family,
      source: "FILE",
      label: meta.label,
      isEvidence: meta.isEvidence,
      criterionIds: meta.criterionIds,
      order,
      file: { create: { ...stored, ownerId, scanStatus: "CLEAN" as const } },
    },
    select: { id: true },
  });
}
