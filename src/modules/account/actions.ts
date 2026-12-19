"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { str } from "@/lib/form-data";
import { getCurrentUser } from "@/modules/auth/dal";
import { verifyPassword } from "@/modules/auth/password";
import type { FormState } from "@/modules/auth/schemas";
import { deleteSessionCookie } from "@/modules/auth/session";
import { consumeRateLimit } from "@/modules/rate-limit/service";
import { deleteAccount } from "./service";

/** Delete my account (C12): needs the password (or the username, if none was set) and typing DELETE. */
export async function deleteAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  if (str(formData, "confirm").trim() !== "DELETE") return { fieldErrors: { confirm: "Type DELETE to confirm." } };
  const limit = await consumeRateLimit(`delete-account:${user.id}`, 5, 3600);
  if (!limit.ok) return { message: "Too many attempts. Try again later." };
  const record = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true, passwordSet: true, username: true } });
  if (record && !record.passwordSet) {
    if (str(formData, "username").trim() !== record.username) return { fieldErrors: { username: "That isn't your username." } };
  } else if (!record || !(await verifyPassword(record.passwordHash, str(formData, "password")))) {
    return { fieldErrors: { password: "That password isn't correct." } };
  }
  await deleteAccount(user.id);
  await deleteSessionCookie();
  redirect("/?deleted=1");
}
