/** Shared auth constants. No server-only imports, so proxy.ts can use them. */
export const SESSION_COOKIE = "ts_session";
export const SESSION_DAYS = 30;

/** Pages that require a signed-in user (checked optimistically in proxy, enforced in the DAL). */
export const PROTECTED_PREFIXES = [
  "/home",
  "/my-problems",
  "/my-solutions",
  "/bookmarks",
  "/notifications",
  "/profile",
  "/problems/new",
  "/settings",
  "/onboarding",
  "/moderation",
  "/admin",
] as const;

/** Problem editor: /problems/<id>/edit (the problem page itself is public). */
const PROBLEM_EDIT = /^\/(problems|solutions)\/[^/]+\/edit\/?$/;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`)) || PROBLEM_EDIT.test(pathname);
}
