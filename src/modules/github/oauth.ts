import "server-only";
import { env } from "@/lib/env";

export type GithubIdentity = { githubId: string; login: string; name: string; email: string | null };

/** Sign-in with GitHub is offered only when an OAuth app is configured. */
export const githubEnabled = () => Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);

export const githubCallbackUrl = () => new URL("/api/auth/github/callback", env.NEXT_PUBLIC_APP_URL).toString();

export function githubAuthorizeUrl(state: string): string {
  const url = new URL("https://github.com/login/oauth/authorize");
  url.search = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID!,
    redirect_uri: githubCallbackUrl(),
    scope: "read:user user:email",
    state,
  }).toString();
  return url.toString();
}

/** Exchange the one-time code and read who signed in. The access token is used once and not stored. */
export async function fetchGithubIdentity(code: string): Promise<GithubIdentity | null> {
  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "techsoul" },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: githubCallbackUrl() }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const { access_token: token } = (await tokenResponse.json()) as { access_token?: string };
    if (!token) return null;

    const get = async <T>(path: string): Promise<T | null> => {
      const res = await fetch(`https://api.github.com${path}`, {
        headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "User-Agent": "techsoul" },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      return res.ok ? ((await res.json()) as T) : null;
    };
    const [user, emails] = await Promise.all([
      get<{ id?: number; login?: string; name?: string | null }>("/user"),
      get<{ email: string; primary: boolean; verified: boolean }[]>("/user/emails"),
    ]);
    if (!user?.id || !user.login) return null;
    const email = emails?.find((e) => e.primary && e.verified)?.email.trim().toLowerCase() ?? null;
    return { githubId: String(user.id), login: user.login, name: user.name?.trim() || user.login, email };
  } catch {
    return null;
  }
}
