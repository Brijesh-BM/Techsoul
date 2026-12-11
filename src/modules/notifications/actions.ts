"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { str } from "@/lib/form-data";
import { getCurrentUser } from "@/modules/auth/dal";
import type { FormState } from "@/modules/auth/schemas";

/** Mark one notification (or all, with id "all") as read. Only the owner's rows are touched. */
export async function markReadAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const id = str(formData, "id");
  await db.notification.updateMany({
    where: { userId: user.id, readAt: null, ...(id === "all" ? {} : { id }) },
    data: { readAt: new Date() },
  });
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}

/** Email preference (v1 §15: in-app is always on; email for important events is optional). */
export async function setEmailPreferenceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const on = str(formData, "emailNotifications") === "on";
  await db.user.update({ where: { id: user.id }, data: { emailNotifications: on } });
  revalidatePath("/settings");
  return { ok: true, message: on ? "Email notifications are on." : "Email notifications are off. You'll still see everything under Notifications." };
}
