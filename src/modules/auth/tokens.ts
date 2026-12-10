import "server-only";
import { db } from "@/lib/db";
import { generateToken, sha256 } from "@/lib/crypto";
import { env } from "@/lib/env";
import { sendEmail } from "@/modules/email/mailer";
import { passwordResetEmail, verificationEmail } from "@/modules/email/templates";

const HOUR_MS = 60 * 60 * 1000;

/** Create a fresh verification link (older ones are invalidated) and email it. */
export async function sendVerificationEmail(user: { id: string; email: string; displayName: string }) {
  const token = generateToken();
  await db.$transaction([
    db.emailVerificationToken.deleteMany({ where: { userId: user.id } }),
    db.emailVerificationToken.create({
      data: {
        id: sha256(token),
        userId: user.id,
        email: user.email,
        expiresAt: new Date(Date.now() + 24 * HOUR_MS),
      },
    }),
  ]);
  const url = `${env.NEXT_PUBLIC_APP_URL}/verify-email?token=${encodeURIComponent(token)}`;
  await sendEmail(verificationEmail(user.email, user.displayName, url));
}

export type VerifyResult = "verified" | "already-verified" | "invalid" | "expired";

/**
 * Consume a verification token. Marks the email verified and raises trust level 0 → 1 (Blueprint E.8).
 * The token must belong to the user's *current* email address.
 */
export async function consumeVerificationToken(token: string): Promise<VerifyResult> {
  const record = await db.emailVerificationToken.findUnique({
    where: { id: sha256(token) },
    include: { user: { select: { email: true, emailVerifiedAt: true, trustLevel: true } } },
  });
  if (!record) return "invalid";
  if (record.expiresAt.getTime() <= Date.now()) {
    await db.emailVerificationToken.delete({ where: { id: record.id } });
    return "expired";
  }
  if (record.user.email !== record.email) {
    await db.emailVerificationToken.delete({ where: { id: record.id } });
    return "invalid";
  }
  if (record.user.emailVerifiedAt) {
    await db.emailVerificationToken.deleteMany({ where: { userId: record.userId } });
    return "already-verified";
  }
  await db.$transaction([
    db.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: new Date(), trustLevel: Math.max(record.user.trustLevel, 1) },
    }),
    db.emailVerificationToken.deleteMany({ where: { userId: record.userId } }),
  ]);
  return "verified";
}

/** Create a 1-hour, single-use reset link and email it. */
export async function sendPasswordResetEmail(user: { id: string; email: string; displayName: string }) {
  const token = generateToken();
  await db.$transaction([
    db.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
    db.passwordResetToken.create({
      data: { id: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + HOUR_MS) },
    }),
  ]);
  const url = `${env.NEXT_PUBLIC_APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
  await sendEmail(passwordResetEmail(user.email, user.displayName, url));
}

/** Returns the user id if the reset token is valid and unused; does not consume it. */
export async function findValidResetToken(token: string): Promise<{ id: string; userId: string } | null> {
  const record = await db.passwordResetToken.findUnique({ where: { id: sha256(token) } });
  if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) return null;
  return { id: record.id, userId: record.userId };
}
