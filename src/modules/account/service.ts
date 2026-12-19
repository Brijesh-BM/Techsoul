import "server-only";
import { generateToken } from "@/lib/crypto";
import { db } from "@/lib/db";
import { recordAudit } from "@/modules/audit/service";
import { hashPassword } from "@/modules/auth/password";
import { deleteObject } from "@/modules/files/storage";
import { PENDING_STATUSES } from "@/modules/solutions/rules";
import { refreshReviewState, refreshSolutionCount, transition } from "@/modules/solutions/service";
import { ACTIVE_STATUSES } from "@/modules/problems/constants";

/**
 * Everything Techsoul holds about a user, as JSON (Blueprint C12, DPDP right of access).
 * Includes drafts and private content that only the user can see.
 */
export async function exportUserData(userId: string) {
  const [user, problems, solutions, comments, bookmarks, contributions, notifications, reputation, reports, participations, verifications] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        email: true, username: true, githubLogin: true, role: true, status: true, trustLevel: true, createdAt: true, emailVerifiedAt: true,
        ageConfirmedAt: true, termsAcceptedAt: true, termsVersion: true, lastLoginAt: true, emailNotifications: true,
        profile: { select: { displayName: true, headline: true, bio: true, location: true, websiteUrl: true, githubUrl: true, linkedinUrl: true, showLocation: true, showLinks: true } },
        domains: { select: { kind: true, domain: { select: { name: true } } } },
        technologies: { select: { technology: { select: { name: true } } } },
        skills: { select: { name: true } },
      },
    }),
    db.problem.findMany({
      where: { creatorId: userId },
      select: {
        id: true, status: true, title: true, summary: true, description: true, currentBehavior: true, expectedBehavior: true, attempted: true,
        constraints: true, expectedOutcome: true, templateData: true, createdAt: true, publishedAt: true,
        criteria: { select: { text: true }, orderBy: { order: "asc" } },
        resources: { select: { label: true, kind: true, url: true, file: { select: { originalName: true, size: true } } } },
        revisions: { select: { number: true, changeSummary: true, createdAt: true } },
      },
    }),
    db.solution.findMany({
      where: { solverId: userId },
      select: {
        id: true, status: true, problemId: true, createdAt: true, firstSubmittedAt: true, acceptedAt: true, isPublished: true,
        versions: {
          select: {
            number: true, title: true, summary: true, explanation: true, instructions: true, aiDisclosure: true, licenseId: true, changeNote: true, submittedAt: true,
            artifacts: { select: { label: true, family: true, source: true, url: true, commitSha: true, snippet: true, file: { select: { originalName: true, size: true } } } },
            assessments: { select: { by: true, criterionText: true, result: true, note: true } },
          },
        },
        reviews: { select: { decision: true, feedback: true, createdAt: true, licenseSnapshot: true } },
      },
    }),
    db.comment.findMany({ where: { authorId: userId }, select: { problemId: true, kind: true, body: true, createdAt: true, editedAt: true, deletedAt: true } }),
    db.bookmark.findMany({ where: { userId }, select: { problemId: true, createdAt: true } }),
    db.contribution.findMany({ where: { authorId: userId }, select: { problemId: true, kind: true, title: true, body: true, url: true, usefulAt: true, createdAt: true } }),
    db.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 500, select: { type: true, title: true, body: true, url: true, readAt: true, createdAt: true } }),
    db.reputationEvent.findMany({ where: { userId }, select: { amount: true, reason: true, sourceType: true, sourceId: true, createdAt: true } }),
    db.report.findMany({ where: { reporterId: userId }, select: { targetType: true, targetId: true, reason: true, details: true, status: true, createdAt: true } }),
    db.workspaceParticipant.findMany({ where: { userId }, select: { problemId: true, kind: true, etaAt: true, planNote: true, startedAt: true, leftAt: true } }),
    db.verificationRecord.findMany({ where: { verifierId: userId }, select: { kind: true, passed: true, method: true, environment: true, commitSha: true, createdAt: true } }),
  ]);
  return { exportedAt: new Date().toISOString(), format: "techsoul-export-v1", user, problems, solutions, comments, contributions, bookmarks, participations, verifications, notifications, reputation, reports };
}

/**
 * Delete an account (Blueprint C12, DPDP right to erasure). Personal data is erased; drafts are
 * deleted; published problems, submitted solutions and comments stay for the people who rely on
 * them but are attributed to "Deleted user". Open work is closed fairly: pending solutions are
 * withdrawn, and the user's active problems are closed so solvers aren't left waiting.
 */
export async function deleteAccount(userId: string) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, email: true, profile: { select: { avatarKey: true } } } });

  const draftProblems = await db.problem.findMany({ where: { creatorId: userId, publishedAt: null }, select: { id: true, resources: { select: { fileId: true } } } });
  const draftSolutions = await db.solution.findMany({
    where: { solverId: userId, firstSubmittedAt: null },
    select: { id: true, versions: { select: { artifacts: { select: { fileId: true } } } } },
  });
  const fileIds = [
    ...draftProblems.flatMap((p) => p.resources.flatMap((r) => (r.fileId ? [r.fileId] : []))),
    ...draftSolutions.flatMap((s) => s.versions.flatMap((v) => v.artifacts.flatMap((a) => (a.fileId ? [a.fileId] : [])))),
  ];
  const fileKeys = (await db.fileObject.findMany({ where: { id: { in: fileIds } }, select: { key: true } })).map((f) => f.key);
  const placeholderHash = await hashPassword(generateToken(32));
  const suffix = userId.slice(-10);

  await db.$transaction(async (tx) => {
    await tx.problem.deleteMany({ where: { id: { in: draftProblems.map((p) => p.id) } } });
    await tx.solution.deleteMany({ where: { id: { in: draftSolutions.map((s) => s.id) } } });
    await tx.fileObject.deleteMany({ where: { id: { in: fileIds } } });

    // Withdraw the user's pending solutions.
    const pending = await tx.solution.findMany({ where: { solverId: userId, status: { in: PENDING_STATUSES } }, select: { id: true, status: true, problemId: true } });
    for (const s of pending) {
      await transition(tx, s, "WITHDRAWN", null, "Withdrawn: the solver deleted their account.", { withdrawnAt: new Date() });
      await refreshSolutionCount(tx, s.problemId);
      await refreshReviewState(tx, s.problemId);
    }
    // Close the user's active problems; their pending solutions become "Not selected".
    const active = await tx.problem.findMany({ where: { creatorId: userId, status: { in: ACTIVE_STATUSES } }, select: { id: true } });
    for (const p of active) {
      const waiting = await tx.solution.findMany({ where: { problemId: p.id, status: { in: PENDING_STATUSES } }, select: { id: true, status: true } });
      for (const s of waiting) await transition(tx, s, "NOT_SELECTED", null, "The creator deleted their account.");
      await tx.problem.update({ where: { id: p.id }, data: { status: "CLOSED", closedAt: new Date(), closeReason: "OTHER", closeNote: "The creator deleted their account." } });
      await tx.problemActivity.create({ data: { problemId: p.id, type: "PROBLEM_CLOSED", data: { reason: "Creator deleted their account" } } });
      await refreshSolutionCount(tx, p.id);
    }

    await tx.workspaceParticipant.updateMany({ where: { userId, leftAt: null }, data: { leftAt: new Date() } });
    await tx.bookmark.deleteMany({ where: { userId } });
    await tx.notification.deleteMany({ where: { userId } });
    await tx.userDomain.deleteMany({ where: { userId } });
    await tx.userTechnology.deleteMany({ where: { userId } });
    await tx.userSkill.deleteMany({ where: { userId } });
    await tx.session.deleteMany({ where: { userId } });
    await tx.emailVerificationToken.deleteMany({ where: { userId } });
    await tx.passwordResetToken.deleteMany({ where: { userId } });
    await tx.pendingGithubSignup.deleteMany({ where: { email: user.email } });
    await tx.userProfile.update({
      where: { userId },
      data: { displayName: "Deleted user", headline: null, bio: null, location: null, websiteUrl: null, githubUrl: null, linkedinUrl: null, avatarKey: null, showLocation: false, showLinks: false },
    });
    await tx.user.update({
      where: { id: userId },
      data: {
        email: `deleted+${suffix}@deleted.invalid`,
        username: `deleted-${suffix}`,
        usernameKey: `deleted-${suffix}`,
        passwordHash: placeholderHash,
        passwordSet: true,
        githubId: null,
        githubLogin: null,
        status: "DELETED",
        deletedAt: new Date(),
        role: "USER",
        emailNotifications: false,
      },
    });
    await recordAudit({ actorId: null, action: "account.user.delete", targetType: "User", targetId: userId }, tx);
  });

  await Promise.allSettled([...fileKeys, ...(user.profile?.avatarKey ? [user.profile.avatarKey] : [])].map((k) => deleteObject(k)));
}
