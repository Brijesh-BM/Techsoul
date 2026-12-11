import "server-only";
import { db } from "@/lib/db";
import { notify } from "@/modules/notifications/notify";

/**
 * Tell everyone following a problem (interested or working, not left) that its requirements
 * changed (Blueprint D.4): in-app notification plus email. Call from `after()`.
 */
export async function notifyRequirementsChanged(problemId: string, revision: number, summary: string, actorId: string) {
  const problem = await db.problem.findUnique({
    where: { id: problemId },
    select: { title: true, participants: { where: { leftAt: null, userId: { not: actorId } }, select: { userId: true } } },
  });
  if (!problem) return;
  await notify(
    problem.participants.map((p) => ({
      userId: p.userId,
      type: "problem.requirements_changed",
      title: `Requirements updated: ${problem.title}`,
      body: `the requirements of “${problem.title}”, which you are following, changed (revision ${revision}): ${summary}`,
      url: `/problems/${problemId}`,
      email: true,
    })),
  );
}
