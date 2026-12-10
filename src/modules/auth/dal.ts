import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { readSessionToken, validateSessionToken } from "./session";

/**
 * Data Access Layer for authentication (Next.js "DAL" pattern).
 * Every page, Server Action and Route Handler gets the user from here — never from the client.
 * Only a narrow, non-sensitive shape is returned (no password hash, no session token).
 */
export type CurrentUser = {
  id: string;
  sessionId: string;
  email: string;
  username: string;
  role: "USER" | "MODERATOR" | "ADMIN";
  trustLevel: number;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  displayName: string;
  avatarKey: string | null;
};

/** The signed-in user for this request, or null. Deduplicated per request with React `cache`. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = await readSessionToken();
  if (!token) return null;
  const session = await validateSessionToken(token);
  if (!session) return null;

  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      username: true,
      role: true,
      status: true,
      trustLevel: true,
      emailVerifiedAt: true,
      onboardingCompletedAt: true,
      profile: { select: { displayName: true, avatarKey: true } },
    },
  });
  // Suspended or deleted accounts are treated as signed out.
  if (!user || user.status !== "ACTIVE") return null;

  return {
    id: user.id,
    sessionId: session.sessionId,
    email: user.email,
    username: user.username,
    role: user.role,
    trustLevel: user.trustLevel,
    emailVerified: user.emailVerifiedAt !== null,
    onboardingCompleted: user.onboardingCompletedAt !== null,
    displayName: user.profile?.displayName ?? user.username,
    avatarKey: user.profile?.avatarKey ?? null,
  };
});

/** Require a signed-in user; otherwise redirect to login (returning here afterwards). */
export async function requireUser(returnTo?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(returnTo ? `/login?next=${encodeURIComponent(returnTo)}` : "/login");
  return user;
}

/** Require a signed-in user with a verified email (trust level ≥ 1, Blueprint E.8). */
export async function requireVerifiedUser(returnTo?: string): Promise<CurrentUser> {
  const user = await requireUser(returnTo);
  if (!user.emailVerified) redirect("/settings?verify=required");
  return user;
}
