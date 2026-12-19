import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, SESSION_DAYS, isProtectedPath } from "@/modules/auth/constants";

/**
 * Optimistic auth checks (Next.js Proxy, formerly Middleware).
 * - Signed-out visitors to protected pages are redirected to /login before rendering.
 * - For signed-in visitors, the session cookie's lifetime is refreshed so active users stay signed in
 *   (the database session is the authority; it is validated and extended in the DAL).
 * This is NOT the security boundary: every page and action re-verifies the session on the server.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (!token && isProtectedPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  if (token && request.method === "GET") {
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://"),
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    });
  }
  return response;
}

export const config = {
  // Run on pages only — skip API routes, media, Next internals and static files.
  matcher: ["/((?!api|media|_next/static|_next/image|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)"],
};
