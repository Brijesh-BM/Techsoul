/** Who may see a problem (Blueprint E.6). One place, so pages, downloads and search agree. */
import type { ProblemStatus, UserRole, ProblemVisibility } from "@/generated/prisma/enums";
import { PUBLIC_STATUSES } from "./constants";

type Problem = { status: ProblemStatus; visibility: ProblemVisibility; creatorId: string };
type Viewer = { id: string; role: UserRole } | null;

/**
 * Drafts → creator only; pending review → creator and moderators; removed → moderators only;
 * public statuses → everyone, unless the problem is private (then creator and moderators).
 */
export function canViewProblem(problem: Problem, viewer: Viewer): boolean {
  const isCreator = viewer?.id === problem.creatorId;
  const isStaff = viewer?.role === "MODERATOR" || viewer?.role === "ADMIN";
  if (problem.status === "DRAFT") return isCreator;
  if (problem.status === "PENDING_REVIEW") return isCreator || isStaff;
  if (problem.status === "REMOVED") return isStaff;
  return PUBLIC_STATUSES.includes(problem.status) && (problem.visibility === "PUBLIC" || isCreator || isStaff);
}
