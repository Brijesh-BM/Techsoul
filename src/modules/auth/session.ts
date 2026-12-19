import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { generateToken, sha256 } from "@/lib/crypto";
import { env } from "@/lib/env";
import { SESSION_COOKIE, SESSION_DAYS } from "./constants";

/**
 * Database-backed sessions.
 * - The cookie holds a random 256-bit token; the database stores only its SHA-256 hash.
 * - Sessions last 30 days and slide: when fewer than 15 days remain, the expiry is extended.
 * - Logging out deletes the row, so revocation is immediate (also "log out everywhere").
 */
const RENEW_WHEN_DAYS_LEFT = 15;
const DAY_MS = 24 * 60 * 60 * 1000;

export type ValidatedSession = {
  sessionId: string;
  userId: string;
  expiresAt: Date;
};

function cookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: env.NEXT_PUBLIC_APP_URL.startsWith("https://"),
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}

/** Create a session for the user and set the cookie. Call from Server Actions / Route Handlers only. */
export async function createSession(userId: string, userAgent: string | null) {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY_MS);
  await db.session.create({
    data: { id: sha256(token), userId, expiresAt, userAgent },
  });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(expiresAt));
}

/** Look up and (if needed) extend a session. Returns null for unknown or expired tokens. */
export async function validateSessionToken(token: string): Promise<ValidatedSession | null> {
  const sessionId = sha256(token);
  const session = await db.session.findUnique({
    where: { id: sessionId },
    select: { id: true, userId: true, expiresAt: true, lastSeenAt: true },
  });
  if (!session) return null;

  const now = Date.now();
  if (session.expiresAt.getTime() <= now) {
    await db.session.deleteMany({ where: { id: sessionId } });
    return null;
  }

  let expiresAt = session.expiresAt;
  const renew = expiresAt.getTime() - now < RENEW_WHEN_DAYS_LEFT * DAY_MS;
  const touch = now - session.lastSeenAt.getTime() > 60 * 60 * 1000; // at most hourly writes
  if (renew || touch) {
    if (renew) expiresAt = new Date(now + SESSION_DAYS * DAY_MS);
    await db.session.update({
      where: { id: sessionId },
      data: { expiresAt, lastSeenAt: new Date(now) },
    });
  }
  return { sessionId, userId: session.userId, expiresAt };
}

export async function readSessionToken(): Promise<string | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return value && value.length >= 20 && value.length <= 200 ? value : null;
}

export async function deleteSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function invalidateSession(sessionId: string) {
  await db.session.deleteMany({ where: { id: sessionId } });
}

/** Revoke every session of a user, optionally keeping one (e.g. "log out other devices"). */
export async function invalidateUserSessions(userId: string, exceptSessionId?: string) {
  await db.session.deleteMany({
    where: { userId, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) },
  });
}

/** Number of the user's other active sessions (devices), for the Settings page. */
export async function countOtherSessions(userId: string, currentSessionId: string) {
  return db.session.count({
    where: { userId, id: { not: currentSessionId }, expiresAt: { gt: new Date() } },
  });
}
