import "server-only";
import { db } from "@/lib/db";
import { generateToken } from "@/lib/crypto";
import { hashPassword } from "@/modules/auth/password";
import { TERMS_VERSION } from "@/modules/auth/schemas";
import { RUNNER_USERNAME } from "./constants";
import { formatVerificationMethod, type ChallengeSpec, type RunnerExecutionResult } from "./rules";

export { RUNNER_USERNAME };
const RUNNER_EMAIL = "runner@techsoul.local";

/**
 * Ensures the unloginable system bot user exists for attributing automated CONTROLLED_TEST
 * VerificationRecord entries without requiring a destructive schema migration.
 */
export async function getOrCreateRunnerUser() {
  const existing = await db.user.findUnique({ where: { usernameKey: RUNNER_USERNAME }, select: { id: true } });
  if (existing) return existing;
  const now = new Date();
  const unguessable = await hashPassword(generateToken(32));
  try {
    return await db.user.create({
      data: {
        email: RUNNER_EMAIL,
        emailVerifiedAt: now,
        passwordHash: unguessable,
        passwordSet: false,
        username: RUNNER_USERNAME,
        usernameKey: RUNNER_USERNAME,
        role: "USER",
        trustLevel: 3,
        ageConfirmedAt: now,
        termsAcceptedAt: now,
        termsVersion: TERMS_VERSION,
        onboardingCompletedAt: now,
        emailNotifications: false,
        profile: {
          create: {
            displayName: "Techsoul Test Runner",
            headline: "Automated sandboxed verification bot for practice challenges.",
          },
        },
      },
      select: { id: true },
    });
  } catch (err) {
    // Handle concurrent first-time creation racing on unique usernameKey/email.
    if (err && typeof err === "object" && "code" in err && err.code === "P2002") {
      const winner = await db.user.findUnique({ where: { usernameKey: RUNNER_USERNAME }, select: { id: true } });
      if (winner) return winner;
    }
    throw err;
  }
}

/** Records an automated runner execution as a Level 4 CONTROLLED_TEST VerificationRecord. */
export async function recordAutomatedRun(input: {
  versionId: string;
  spec: ChallengeSpec;
  result: RunnerExecutionResult;
  commitSha?: string | null;
}) {
  const runner = await getOrCreateRunnerUser();
  const method = formatVerificationMethod(input.spec, input.result);
  const sha = input.commitSha && /^[0-9a-f]{40}$/.test(input.commitSha) ? input.commitSha : null;
  const key = {
    versionId_verifierId_kind: {
      versionId: input.versionId,
      verifierId: runner.id,
      kind: "CONTROLLED_TEST" as const,
    },
  };
  return db.verificationRecord.upsert({
    where: key,
    create: {
      versionId: input.versionId,
      verifierId: runner.id,
      kind: "CONTROLLED_TEST",
      passed: input.result.passed,
      method,
      environment: input.result.environment,
      commitSha: sha,
    },
    update: {
      passed: input.result.passed,
      method,
      environment: input.result.environment,
      commitSha: sha,
      createdAt: new Date(),
    },
  });
}
