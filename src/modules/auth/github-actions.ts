"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { str } from "@/lib/form-data";
import { getClientIp, getUserAgent } from "@/lib/request";
import { recordAudit } from "@/modules/audit/service";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { getCurrentUser } from "./dal";
import { completeGithubSignup } from "./github";
import { GITHUB_SIGNUP_COOKIE } from "./github-messages";
import { githubSignupSchema, toFieldErrors, type FormState } from "./schemas";
import { createSession } from "./session";
import { sendPasswordResetEmail } from "./tokens";

export async function completeGithubSignupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { displayName: str(formData, "displayName"), username: str(formData, "username") };
  const limit = await consumeRateLimit(`signup:ip:${await getClientIp()}`, 5, 3600);
  if (!limit.ok) return { message: `Too many attempts. Please try again ${formatRetryAfter(limit.retryAfterSeconds)}.`, values };

  const parsed = githubSignupSchema.safeParse({
    ...values,
    ageConfirmed: formData.get("ageConfirmed"),
    termsAccepted: formData.get("termsAccepted"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const jar = await cookies();
  const result = await completeGithubSignup(jar.get(GITHUB_SIGNUP_COOKIE)?.value, parsed.data);
  if ("problem" in result) {
    if (result.problem === "username") return { fieldErrors: { username: "This username is taken." }, values };
    if (result.problem === "exists") return { message: "An account with this email or GitHub already exists. Try logging in.", values };
    return { message: "This took too long. Start again with “Continue with GitHub”.", values };
  }
  jar.delete(GITHUB_SIGNUP_COOKIE);
  await createSession(result.userId, await getUserAgent());
  redirect("/onboarding");
}

export async function disconnectGithubAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  // Without a password, GitHub is the only way in: it stays until one is set.
  const changed = await db.user.updateMany({
    where: { id: user.id, passwordSet: true, githubId: { not: null } },
    data: { githubId: null, githubLogin: null },
  });
  if (changed.count) await recordAudit({ actorId: user.id, action: "auth.github.unlink", targetType: "User", targetId: user.id });
  revalidatePath("/settings");
}

/** For accounts created with GitHub: emails the normal reset link so they can set a first password. */
export async function sendSetPasswordLinkAction(_prev: FormState): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const limit = await consumeRateLimit(`reset:email:${user.email}`, 3, 3600);
  if (!limit.ok) return { message: `Too many attempts. Please try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };
  await sendPasswordResetEmail({ id: user.id, email: user.email, displayName: user.displayName });
  return { ok: true, message: `We sent a link to ${user.email}.` };
}
