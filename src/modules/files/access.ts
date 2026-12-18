import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/modules/auth/dal";
import { canViewProblem } from "@/modules/problems/access";

/**
 * Who may download a stored file (Blueprint E.6, E.9). Returns the storage key and name, or a
 * reason. Problem resources: anyone who may see the problem. Solution artifacts (sealed): the
 * solver, the problem creator and staff — or, once published, anyone who may see the problem.
 * Removed solutions: the solver and staff only.
 */
export async function authorizeDownload(fileId: string, user: CurrentUser) {
  if (!fileId || fileId.length > 40) return { error: "not-found" as const };
  const file = await db.fileObject.findUnique({
    where: { id: fileId },
    select: {
      key: true,
      originalName: true,
      scanStatus: true,
      problemResources: { select: { problem: { select: { creatorId: true, status: true, visibility: true } } } },
      solutionArtifacts: {
        select: {
          version: {
            select: {
              submittedAt: true,
              solution: { select: { solverId: true, isPublished: true, removedAt: true, problem: { select: { creatorId: true, status: true, visibility: true } } } },
            },
          },
        },
      },
    },
  });
  if (!file) return { error: "not-found" as const };
  const staff = user.role === "MODERATOR" || user.role === "ADMIN";
  const viaProblem = file.problemResources.some(({ problem }) => problem.creatorId === user.id || canViewProblem(problem, user));
  const viaSolution = file.solutionArtifacts.some(({ version }) => {
    const s = version.solution;
    if (s.solverId === user.id) return true;
    if (!version.submittedAt) return false;
    if (staff) return true;
    if (s.removedAt) return false;
    return s.problem.creatorId === user.id || (s.isPublished && canViewProblem(s.problem, user));
  });
  if (!viaProblem && !viaSolution) return { error: "not-found" as const };
  if (file.scanStatus === "FLAGGED") return { error: "flagged" as const };
  return { key: file.key, name: file.originalName };
}
