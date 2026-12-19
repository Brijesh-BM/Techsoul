import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/modules/auth/dal";

/**
 * Solution cards for the workspace Solutions tab (v1 §8.4). Everyone sees the stub
 * (solver, title, date, status, artifact and version counts — E.6); the creator also sees the
 * self-check summary and can open each one. Drafts are never listed, except the viewer's own.
 */
export async function listProblemSolutions(problemId: string, viewer: CurrentUser | null) {
  const rows = await db.solution.findMany({
    where: {
      problemId,
      OR: [{ firstSubmittedAt: { not: null }, removedAt: null }, ...(viewer ? [{ solverId: viewer.id }] : [])],
    },
    orderBy: [{ firstSubmittedAt: { sort: "asc", nulls: "last" } }],
    select: {
      id: true,
      status: true,
      solverId: true,
      firstSubmittedAt: true,
      lastSubmittedAt: true,
      submittedVersion: true,
      currentVersion: true,
      honorableMention: true,
      isPublished: true,
      solver: { select: { username: true, profile: { select: { displayName: true, avatarKey: true } } } },
      versions: {
        where: { submittedAt: { not: null } },
        orderBy: { number: "desc" },
        take: 1,
        select: {
          number: true,
          title: true,
          summary: true,
          _count: { select: { artifacts: true } },
          assessments: { where: { by: "SOLVER" }, select: { result: true } },
        },
      },
    },
  });
  return rows.map((s) => ({ ...s, latest: s.versions[0] ?? null }));
}

export type ProblemSolutionCard = Awaited<ReturnType<typeof listProblemSolutions>>[number];

/** The signed-in solver's solutions (My Solutions, v1 §5). */
export async function listMySolutions(userId: string) {
  return db.solution.findMany({
    where: { solverId: userId },
    orderBy: { updatedAt: "desc" },
    take: 200,
    select: {
      id: true,
      status: true,
      currentVersion: true,
      updatedAt: true,
      firstSubmittedAt: true,
      problem: { select: { id: true, title: true, status: true } },
      versions: { orderBy: { number: "desc" }, take: 1, select: { title: true, submittedAt: true } },
    },
  });
}

/**
 * The accepted solution of a resolved problem (D.8): pinned at the top of the workspace. Its title
 * and summary are public (C16); the full content only if the solver published it.
 */
export async function getAcceptedSolution(problemId: string, solutionId: string | null) {
  if (!solutionId) return null;
  return db.solution.findFirst({
    where: { id: solutionId, problemId, status: "ACCEPTED", removedAt: null },
    select: {
      id: true,
      acceptedAt: true,
      isPublished: true,
      solver: { select: { username: true, profile: { select: { displayName: true, avatarKey: true } } } },
      versions: { where: { submittedAt: { not: null } }, orderBy: { number: "desc" }, take: 1, select: { title: true, summary: true } },
    },
  });
}

export async function listLicenses() {
  return db.license.findMany({ orderBy: { sortOrder: "asc" } });
}

/** Whether the user owns the solution (used to redirect away from a non-editable editor). */
export async function isSolutionOwner(solutionId: string, userId: string): Promise<boolean> {
  return (await db.solution.count({ where: { id: solutionId, solverId: userId } })) > 0;
}

/** The creator's latest "request changes" feedback, shown in the revision editor (D.7). */
export async function latestChangeRequest(solutionId: string): Promise<string | null> {
  const e = await db.solutionStatusEvent.findFirst({
    where: { solutionId, to: "CHANGES_REQUESTED" },
    orderBy: { createdAt: "desc" },
    select: { note: true },
  });
  return e?.note ?? null;
}

/** Data for the compare view (D.6). Null unless the user created the problem. */
export async function getComparison(problemId: string, creatorId: string) {
  const problem = await db.problem.findFirst({
    where: { id: problemId, creatorId },
    select: { id: true, title: true, criteria: { orderBy: { order: "asc" }, select: { id: true, text: true } } },
  });
  if (!problem) return null;
  const solutions = await db.solution.findMany({
    where: { problemId, firstSubmittedAt: { not: null }, removedAt: null },
    orderBy: { firstSubmittedAt: "asc" },
    select: {
      id: true,
      status: true,
      solver: { select: { username: true, profile: { select: { displayName: true } } } },
      versions: {
        where: { submittedAt: { not: null } },
        orderBy: { number: "desc" },
        take: 1,
        select: {
          number: true,
          title: true,
          aiDisclosure: true,
          license: { select: { name: true } },
          artifacts: { select: { id: true, label: true, family: true, isEvidence: true } },
          assessments: true,
        },
      },
    },
  });
  return { problem, solutions };
}
