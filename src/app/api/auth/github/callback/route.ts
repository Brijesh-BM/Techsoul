import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getClientIp, getUserAgent } from "@/lib/request";
import { getCurrentUser } from "@/modules/auth/dal";
import { PENDING_SIGNUP_MINUTES, createPendingSignup, resolveGithubSignIn, type GithubError } from "@/modules/auth/github";
import { GITHUB_SIGNUP_COOKIE, GITHUB_STATE_COOKIE } from "@/modules/auth/github-messages";
import { createSession } from "@/modules/auth/session";
import { fetchGithubIdentity, githubEnabled } from "@/modules/github/oauth";
import { consumeRateLimit } from "@/modules/rate-limit/service";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  const to = (path: string) => {
    const response = NextResponse.redirect(new URL(path, env.NEXT_PUBLIC_APP_URL));
    response.cookies.set(GITHUB_STATE_COOKIE, "", { path: "/api/auth/github", maxAge: 0 });
    return response;
  };
  const fail = (code: GithubError) => to(`${user ? "/settings" : "/login"}?github=${code}`);

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  // The state must match the cookie set in this browser, or someone else started this sign-in.
  if (!githubEnabled() || !code || !state || state !== request.cookies.get(GITHUB_STATE_COOKIE)?.value) return fail("failed");
  const limit = await consumeRateLimit(`github-callback:ip:${await getClientIp()}`, 30, 15 * 60);
  if (!limit.ok) return fail("failed");

  const identity = await fetchGithubIdentity(code);
  if (!identity) return fail("failed");
  const outcome = await resolveGithubSignIn(identity, user?.id ?? null);

  switch (outcome.kind) {
    case "error":
      return fail(outcome.code);
    case "linked":
      return to("/settings?github=connected");
    case "login": {
      const account = await db.user.update({
        where: { id: outcome.userId },
        data: { lastLoginAt: new Date() },
        select: { onboardingCompletedAt: true },
      });
      await createSession(outcome.userId, await getUserAgent());
      return to(account.onboardingCompletedAt ? "/home" : "/onboarding");
    }
    case "signup": {
      const response = to("/signup/github");
      response.cookies.set(GITHUB_SIGNUP_COOKIE, await createPendingSignup(outcome.identity), {
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: PENDING_SIGNUP_MINUTES * 60,
      });
      return response;
    }
  }
}
