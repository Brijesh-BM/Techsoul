import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/modules/auth/dal";
import { PUBLIC_STATUSES } from "@/modules/problems/constants";

/**
 * Who may download a stored file (Blueprint E.6, E.9). Returns the storage key and name, or a
 * reason. Problem resources: anyone verified when the problem is public; otherwise the creator
 * (and staff for pending or removed problems). Solution artifacts (sealed): the solver, the
 * problem creator and staff — or anyone verified once published. Removed solutions: staff only.
 */
export async function authorizeDownload(fileId: string, user: CurrentUser) {
  if (!fileId || fileId.length > 40) return { error: "not-found" as const };
  const file = await db.fileObject.findUnique({
    where: { id: fileId },
    select: {
      key: true,
      originalName: true,
      scanStatus: true,
      problemResources: { select: { problem: { select: { creatorId: true, status: true } } } },
      solutionArtifacts: {
        select: {
          version: {
            select: {
              submittedAt: true,
              solution: { select: { solverId: true, isPublished: true, removedAt: true, problem: { select: { creatorId: true } } } },
            },
          },
        },
      },
    },
  });
  if (!file) return { error: "not-found" as const };
  const staff = user.role === "MODERATOR" || user.role === "ADMIN";
  const viaProblem = file.problemResources.some(
    ({ problem }) =>
      problem.creatorId === user.id ||
      PUBLIC_STATUSES.includes(problem.status) ||
      (staff && (problem.status === "PENDING_REVIEW" || problem.status === "REMOVED")),
  );
  const viaSolution = file.solutionArtifacts.some(({ version }) => {
    const s = version.solution;
    if (s.solverId === user.id) return true;
    if (!version.submittedAt) return false;
    if (staff) return true;
    if (s.removedAt) return false;
    return s.problem.creatorId === user.id || s.isPublished;
  });
  if (!viaProblem && !viaSolution) return { error: "not-found" as const };
  if (file.scanStatus === "FLAGGED") return { error: "flagged" as const };
  return { key: file.key, name: file.originalName };
}
