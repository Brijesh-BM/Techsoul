import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { generateToken, sha256 } from "@/lib/crypto";
import { db } from "@/lib/db";
import { recordAudit } from "@/modules/audit/service";
import type { GithubIdentity } from "@/modules/github/oauth";
import { hashPassword } from "./password";
import { TERMS_VERSION } from "./schemas";
import { recomputeTrustLevel } from "./trust";

export type GithubError = "failed" | "taken" | "no-email" | "password-first" | "verify-first" | "unavailable";

export type GithubOutcome =
  | { kind: "linked" }
  | { kind: "login"; userId: string }
  | { kind: "signup"; identity: GithubIdentity & { email: string } }
  | { kind: "error"; code: GithubError };

export const PENDING_SIGNUP_MINUTES = 15;

const link = (userId: string, identity: GithubIdentity) =>
  db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { githubId: identity.githubId, githubLogin: identity.login } });
    await recordAudit({ actorId: userId, action: "auth.github.link", targetType: "User", targetId: userId }, tx);
  });

/** Decides what a returning GitHub identity means. `currentUserId` is set when connecting from Settings. */
export async function resolveGithubSignIn(identity: GithubIdentity, currentUserId: string | null): Promise<GithubOutcome> {
  const owner = await db.user.findUnique({ where: { githubId: identity.githubId }, select: { id: true, status: true } });

  if (currentUserId) {
    if (owner && owner.id !== currentUserId) return { kind: "error", code: "taken" };
    // Otherwise someone who registered another person's address could attach their own GitHub
    // and keep access after the real owner resets the password.
    const current = await db.user.findUnique({ where: { id: currentUserId }, select: { emailVerifiedAt: true } });
    if (!current?.emailVerifiedAt) return { kind: "error", code: "verify-first" };
    await link(currentUserId, identity);
    return { kind: "linked" };
  }
  if (owner) return owner.status === "ACTIVE" ? { kind: "login", userId: owner.id } : { kind: "error", code: "unavailable" };
  if (!identity.email) return { kind: "error", code: "no-email" };

  const byEmail = await db.user.findUnique({
    where: { email: identity.email },
    select: { id: true, status: true, emailVerifiedAt: true, githubId: true },
  });
  if (byEmail) {
    if (byEmail.status !== "ACTIVE") return { kind: "error", code: "unavailable" };
    // Anyone can register an address they don't own. Linking to an unverified account would let
    // whoever set its password share it with the real owner of the address.
    if (!byEmail.emailVerifiedAt || byEmail.githubId) return { kind: "error", code: "password-first" };
    await link(byEmail.id, identity);
    return { kind: "login", userId: byEmail.id };
  }
  return { kind: "signup", identity: { ...identity, email: identity.email } };
}

/** Holds a new person's GitHub identity while they confirm age and terms. Returns the cookie token. */
export async function createPendingSignup(identity: GithubIdentity & { email: string }): Promise<string> {
  const token = generateToken();
  await db.pendingGithubSignup.deleteMany({ where: { OR: [{ githubId: identity.githubId }, { expiresAt: { lt: new Date() } }] } });
  await db.pendingGithubSignup.create({
    data: {
      id: sha256(token),
      githubId: identity.githubId,
      githubLogin: identity.login,
      email: identity.email,
      name: identity.name.slice(0, 60),
      expiresAt: new Date(Date.now() + PENDING_SIGNUP_MINUTES * 60_000),
    },
  });
  return token;
}

export async function findPendingSignup(token: string | undefined) {
  if (!token || token.length > 200) return null;
  return db.pendingGithubSignup.findFirst({ where: { id: sha256(token), expiresAt: { gt: new Date() } } });
}

/** Creates the account. Returns its id, or what stood in the way. */
export async function completeGithubSignup(
  token: string | undefined,
  data: { username: string; displayName: string },
): Promise<{ userId: string } | { problem: "expired" | "username" | "exists" }> {
  const pending = await findPendingSignup(token);
  if (!pending) return { problem: "expired" };
  const usernameKey = data.username.toLowerCase();
  if (await db.user.findUnique({ where: { usernameKey }, select: { id: true } })) return { problem: "username" };
  const now = new Date();
  // The account has no password until its owner sets one through "forgot password".
  const passwordHash = await hashPassword(generateToken(32));
  try {
    const user = await db.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: pending.email,
          emailVerifiedAt: now, // GitHub verified it
          username: data.username,
          usernameKey,
          passwordHash,
          passwordSet: false,
          githubId: pending.githubId,
          githubLogin: pending.githubLogin,
          ageConfirmedAt: now,
          termsAcceptedAt: now,
          termsVersion: TERMS_VERSION,
          profile: { create: { displayName: data.displayName, githubUrl: `https://github.com/${pending.githubLogin}` } },
        },
        select: { id: true },
      });
      await tx.pendingGithubSignup.delete({ where: { id: pending.id } });
      await recordAudit({ actorId: created.id, action: "auth.github.signup", targetType: "User", targetId: created.id }, tx);
      return created;
    });
    await recomputeTrustLevel(user.id);
    return { userId: user.id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { problem: "exists" };
    throw error;
  }
}
