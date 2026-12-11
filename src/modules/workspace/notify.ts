import "server-only";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { sendEmail } from "@/modules/email/mailer";
import { requirementsChangedEmail } from "@/modules/email/templates";

/**
 * Tell everyone following a problem (interested or working, not left) that its requirements
 * changed (Blueprint D.4). Email for now; in-app notifications arrive in Phase 7.
 * Call from `after()` so the creator's request isn't delayed. Failures are logged, never thrown.
 */
export async function notifyRequirementsChanged(problemId: string, revision: number, summary: string, actorId: string) {
  try {
    const problem = await db.problem.findUnique({
      where: { id: problemId },
      select: {
        title: true,
        participants: {
          where: { leftAt: null, userId: { not: actorId }, user: { status: "ACTIVE", emailVerifiedAt: { not: null } } },
          select: { user: { select: { email: true, profile: { select: { displayName: true } } } } },
        },
      },
    });
    if (!problem) return;
    const url = `${env.NEXT_PUBLIC_APP_URL}/problems/${problemId}`;
    await Promise.allSettled(
      problem.participants.map(({ user }) =>
        sendEmail(requirementsChangedEmail(user.email, user.profile?.displayName ?? "there", problem.title, revision, summary, url)),
      ),
    );
  } catch (error) {
    console.error("notifyRequirementsChanged failed", error);
  }
}
