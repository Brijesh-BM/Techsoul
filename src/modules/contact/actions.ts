"use server";

import { after } from "next/server";
import { db } from "@/lib/db";
import { str } from "@/lib/form-data";
import { getClientIp } from "@/lib/request";
import { type FormState, toFieldErrors } from "@/modules/auth/schemas";
import { notify } from "@/modules/notifications/notify";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { CONTACT_TOPICS, contactSchema } from "./schemas";

const HOUR = 60 * 60;
const SENT = "Thanks — your message is with the team. We reply by email and aim to answer within two working days.";

/**
 * Public contact form. Messages reach every admin as an in-app notification and an email,
 * so no new storage is needed. Rate limited per IP; a hidden honeypot field drops bots silently.
 */
export async function sendContactMessageAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { name: str(formData, "name"), email: str(formData, "email"), topic: str(formData, "topic"), message: str(formData, "message") };
  if (str(formData, "website")) return { ok: true, message: SENT };

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const limit = await consumeRateLimit(`contact:ip:${await getClientIp()}`, 5, HOUR);
  if (!limit.ok) return { message: `You’ve sent several messages already. Please try again ${formatRetryAfter(limit.retryAfterSeconds)}.`, values };

  const { name, email, topic, message } = parsed.data;
  const admins = await db.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
  after(() =>
    notify(
      admins.map((a) => ({
        userId: a.id,
        type: "contact.message",
        title: `Contact: ${CONTACT_TOPICS[topic]} — ${name}`,
        body: `${name} (${email}) wrote: ${message}`,
        url: "/admin",
        email: true,
      })),
    ),
  );
  return { ok: true, message: SENT };
}
