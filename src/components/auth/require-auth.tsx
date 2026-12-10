import { requireUser } from "@/modules/auth/dal";

/**
 * Enforces sign-in for pages that don't otherwise read the user (e.g. sections still under
 * construction). Render inside <Suspense fallback={null}>. Redirects to /login if signed out.
 */
export async function RequireAuth({ returnTo }: { returnTo: string }) {
  await requireUser(returnTo);
  return null;
}
