import { NextResponse } from "next/server";
import { generateToken } from "@/lib/crypto";
import { env } from "@/lib/env";
import { getClientIp } from "@/lib/request";
import { GITHUB_STATE_COOKIE } from "@/modules/auth/github-messages";
import { githubAuthorizeUrl, githubEnabled } from "@/modules/github/oauth";
import { consumeRateLimit } from "@/modules/rate-limit/service";

/** Starts "Continue with GitHub" (also used by "Connect GitHub" in Settings). */
export async function GET() {
  const login = new URL("/login", env.NEXT_PUBLIC_APP_URL);
  if (!githubEnabled()) return NextResponse.redirect(login);
  const limit = await consumeRateLimit(`github-start:ip:${await getClientIp()}`, 30, 15 * 60);
  if (!limit.ok) return NextResponse.redirect(login);

  const state = generateToken();
  const response = NextResponse.redirect(githubAuthorizeUrl(state));
  response.cookies.set(GITHUB_STATE_COOKIE, state, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/github",
    maxAge: 600,
  });
  return response;
}
