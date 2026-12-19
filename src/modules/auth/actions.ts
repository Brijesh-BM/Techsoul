"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getClientIp, getUserAgent, safeRedirectPath } from "@/lib/request";
import { recordAudit } from "@/modules/audit/service";
import { sendEmail } from "@/modules/email/mailer";
import { passwordChangedEmail } from "@/modules/email/templates";
import { consumeRateLimit, formatRetryAfter, resetRateLimit } from "@/modules/rate-limit/service";
import { getCurrentUser, requireUser } from "./dal";
import { hashPassword, verifyAgainstDummy, verifyPassword } from "./password";
import {
  TERMS_VERSION,
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  toFieldErrors,
  type FormState,
} from "./schemas";
import { createSession, deleteSessionCookie, invalidateSession, invalidateUserSessions } from "./session";
import {
  consumeVerificationToken,
  findValidResetToken,
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "./tokens";

const MIN = 60;
const HOUR = 60 * MIN;

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

function tooMany(seconds: number): FormState {
  return { message: `Too many attempts. Please try again ${formatRetryAfter(seconds)}.` };
}

// ── Sign up ───────────────────────────────────────────────────

export async function signupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    displayName: str(formData, "displayName"),
    username: str(formData, "username"),
    email: str(formData, "email"),
  };

  const ipLimit = await consumeRateLimit(`signup:ip:${await getClientIp()}`, 5, HOUR);
  if (!ipLimit.ok) return { ...tooMany(ipLimit.retryAfterSeconds), values };

  const parsed = signupSchema.safeParse({
    ...values,
    password: str(formData, "password"),
    ageConfirmed: formData.get("ageConfirmed"),
    termsAccepted: formData.get("termsAccepted"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };
  const data = parsed.data;

  const [emailTaken, usernameTaken] = await Promise.all([
    db.user.findUnique({ where: { email: data.email }, select: { id: true } }),
    db.user.findUnique({ where: { usernameKey: data.username.toLowerCase() }, select: { id: true } }),
  ]);
  if (emailTaken || usernameTaken) {
    return {
      values,
      fieldErrors: {
        ...(emailTaken && { email: "An account with this email already exists. Log in or reset your password." }),
        ...(usernameTaken && { username: "This username is taken." }),
      },
    };
  }

  const now = new Date();
  let user: { id: string; email: string };
  try {
    user = await db.user.create({
      data: {
        email: data.email,
        username: data.username,
        usernameKey: data.username.toLowerCase(),
        passwordHash: await hashPassword(data.password),
        ageConfirmedAt: now,
        termsAcceptedAt: now,
        termsVersion: TERMS_VERSION,
        profile: { create: { displayName: data.displayName } },
      },
      select: { id: true, email: true },
    });
  } catch (error) {
    // Two signups raced for the same email/username.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { values, message: "That email or username was just taken. Please choose another." };
    }
    throw error;
  }

  await createSession(user.id, await getUserAgent());
  try {
    await sendVerificationEmail({ id: user.id, email: user.email, displayName: data.displayName });
  } catch (error) {
    // The account exists; the user can resend from Settings.
    console.error("[signup] verification email failed", error);
  }
  redirect("/onboarding");
}

// ── Log in / out ──────────────────────────────────────────────

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: str(formData, "email") };
  const next = safeRedirectPath(str(formData, "next"));

  const parsed = loginSchema.safeParse({ email: values.email, password: str(formData, "password") });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };
  const { email, password } = parsed.data;

  const ip = await getClientIp();
  const [ipLimit, emailLimit] = await Promise.all([
    consumeRateLimit(`login:ip:${ip}`, 30, 15 * MIN),
    consumeRateLimit(`login:email:${email}`, 10, 15 * MIN),
  ]);
  if (!ipLimit.ok || !emailLimit.ok) {
    return { ...tooMany(Math.max(ipLimit.retryAfterSeconds, emailLimit.retryAfterSeconds)), values };
  }

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true, status: true, onboardingCompletedAt: true },
  });
  const valid = user ? await verifyPassword(user.passwordHash, password) : await verifyAgainstDummy(password);
  if (!user || !valid) return { message: "Incorrect email or password.", values };
  if (user.status !== "ACTIVE") {
    return { message: "This account is not active. Contact support if you think this is a mistake.", values };
  }

  await resetRateLimit(`login:email:${email}`);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id, await getUserAgent());
  redirect(user.onboardingCompletedAt ? next : "/onboarding");
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  if (user) await invalidateSession(user.sessionId);
  await deleteSessionCookie();
  redirect("/");
}

// ── Email verification ────────────────────────────────────────

export async function resendVerificationAction(_prev: FormState): Promise<FormState> {
  const user = await requireUser("/settings");
  if (user.emailVerified) return { ok: true, message: "Your email is already verified." };

  const limit = await consumeRateLimit(`verify-resend:${user.id}`, 3, HOUR);
  if (!limit.ok) return tooMany(limit.retryAfterSeconds);

  await sendVerificationEmail({ id: user.id, email: user.email, displayName: user.displayName });
  return { ok: true, message: `We sent a new verification link to ${user.email}.` };
}

export async function verifyEmailAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const limit = await consumeRateLimit(`verify:ip:${await getClientIp()}`, 20, 15 * MIN);
  if (!limit.ok) return tooMany(limit.retryAfterSeconds);

  const token = str(formData, "token");
  if (token.length < 20 || token.length > 200) return { message: "This verification link is invalid." };

  const result = await consumeVerificationToken(token);
  switch (result) {
    case "verified":
    case "already-verified":
      return { ok: true, message: "Your email is verified. Thank you!" };
    case "expired":
      return { message: "This verification link has expired. Request a new one from Settings." };
    default:
      return { message: "This verification link is invalid or was already used." };
  }
}

// ── Password reset ────────────────────────────────────────────

const RESET_SENT_MESSAGE =
  "If an account exists for that email, we've sent a link to reset the password. Check your inbox.";

export async function requestPasswordResetAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: str(formData, "email") };
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };
  const { email } = parsed.data;

  const [ipLimit, emailLimit] = await Promise.all([
    consumeRateLimit(`reset:ip:${await getClientIp()}`, 10, HOUR),
    consumeRateLimit(`reset:email:${email}`, 3, HOUR),
  ]);
  if (!ipLimit.ok) return { ...tooMany(ipLimit.retryAfterSeconds), values };
  // Over the per-email limit we still answer the same way, so the response reveals nothing.
  if (!emailLimit.ok) return { ok: true, message: RESET_SENT_MESSAGE };

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, email: true, status: true, profile: { select: { displayName: true } } },
  });
  if (user && user.status === "ACTIVE") {
    try {
      await sendPasswordResetEmail({
        id: user.id,
        email: user.email,
        displayName: user.profile?.displayName ?? "there",
      });
    } catch (error) {
      console.error("[reset] email failed", error);
    }
  }
  return { ok: true, message: RESET_SENT_MESSAGE };
}

export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const limit = await consumeRateLimit(`reset-submit:ip:${await getClientIp()}`, 20, 15 * MIN);
  if (!limit.ok) return tooMany(limit.retryAfterSeconds);

  const parsed = resetPasswordSchema.safeParse({
    token: str(formData, "token"),
    password: str(formData, "password"),
    confirmPassword: str(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    const fieldErrors = toFieldErrors(parsed.error);
    if (fieldErrors.token) return { message: "This reset link is invalid. Request a new one." };
    return { fieldErrors };
  }

  const record = await findValidResetToken(parsed.data.token);
  if (!record) return { message: "This reset link is invalid, expired or already used. Request a new one." };

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await db.$transaction(async (tx) => {
    // Mark used first; the conditional update makes the token strictly single-use under races.
    const consumed = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (consumed.count !== 1) return null;
    const updated = await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash, passwordSet: true },
      select: { id: true, email: true, profile: { select: { displayName: true } } },
    });
    await tx.passwordResetToken.deleteMany({ where: { userId: record.userId, usedAt: null } });
    await tx.session.deleteMany({ where: { userId: record.userId } });
    await recordAudit({ actorId: record.userId, action: "auth.password.reset", targetType: "User", targetId: record.userId }, tx);
    return updated;
  });
  if (!user) return { message: "This reset link was already used. Request a new one." };

  await deleteSessionCookie();
  sendEmail(passwordChangedEmail(user.email, user.profile?.displayName ?? "there", `${env.NEXT_PUBLIC_APP_URL}/settings`)).catch(
    (error) => console.error("[reset] notification email failed", error),
  );
  redirect("/login?reset=1");
}

// ── Settings: password & sessions ─────────────────────────────

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const current = await requireUser("/settings");
  const limit = await consumeRateLimit(`change-password:${current.id}`, 5, 15 * MIN);
  if (!limit.ok) return tooMany(limit.retryAfterSeconds);

  const parsed = changePasswordSchema.safeParse({
    currentPassword: str(formData, "currentPassword"),
    newPassword: str(formData, "newPassword"),
    confirmPassword: str(formData, "confirmPassword"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const user = await db.user.findUniqueOrThrow({ where: { id: current.id }, select: { passwordHash: true } });
  if (!(await verifyPassword(user.passwordHash, parsed.data.currentPassword))) {
    return { fieldErrors: { currentPassword: "Your current password is incorrect." } };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: current.id }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: current.id, id: { not: current.sessionId } } });
    await recordAudit({ actorId: current.id, action: "auth.password.change", targetType: "User", targetId: current.id }, tx);
  });
  sendEmail(passwordChangedEmail(current.email, current.displayName, `${env.NEXT_PUBLIC_APP_URL}/settings`)).catch(
    (error) => console.error("[settings] notification email failed", error),
  );
  return { ok: true, message: "Password changed. Other devices were signed out." };
}

export async function logoutOtherSessionsAction(_prev: FormState): Promise<FormState> {
  const user = await requireUser("/settings");
  await invalidateUserSessions(user.id, user.sessionId);
  return { ok: true, message: "Signed out of all other devices." };
}
