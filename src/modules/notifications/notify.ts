import "server-only";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { sendEmail } from "@/modules/email/mailer";
import { noticeEmail } from "@/modules/email/templates";

export type NotifyInput = {
  userId: string;
  /** Short machine name, e.g. "solution.submitted". */
  type: string;
  /** One-line title, e.g. "New solution for “…”". */
  title: string;
  /** One or two sentences, continuing "Hi <name>, …" in emails. */
  body: string;
  /** Relative link to open, e.g. /solutions/abc. */
  url: string;
  /** Also send an email, if the user allows email notifications (important events only). */
  email?: boolean;
  /** For scheduled reminders: the same key is only ever delivered once. */
  dedupeKey?: string;
};

/**
 * The single entry point for telling a user something happened (v1 §15): stores an in-app
 * notification and, for important events, sends an email if the user wants email.
 * Never throws — a failed notification must not break the action that caused it.
 * Call it inside `after()` (or from jobs) so requests aren't delayed. Returns how many were delivered.
 */
export async function notify(input: NotifyInput | NotifyInput[]): Promise<number> {
  let delivered = 0;
  for (const n of Array.isArray(input) ? input : [input]) {
    try {
      const user = await db.user.findUnique({
        where: { id: n.userId },
        select: { email: true, status: true, emailVerifiedAt: true, emailNotifications: true, profile: { select: { displayName: true } } },
      });
      if (!user || user.status !== "ACTIVE") continue;

      const created = await db.notification.createMany({
        data: [{ userId: n.userId, type: n.type, title: n.title.slice(0, 200), body: n.body.slice(0, 1000), url: n.url, dedupeKey: n.dedupeKey ?? null }],
        skipDuplicates: true,
      });
      if (created.count === 0) continue; // already delivered (dedupeKey)
      delivered++;

      if (n.email && user.emailNotifications && user.emailVerifiedAt) {
        await sendEmail(
          noticeEmail({
            to: user.email,
            subject: n.title,
            heading: n.title,
            intro: `Hi ${user.profile?.displayName ?? "there"}, ${n.body}`,
            actionLabel: "Open in Techsoul",
            url: `${env.NEXT_PUBLIC_APP_URL}${n.url}`,
          }),
        );
      }
    } catch (error) {
      console.error("notify failed", n.type, error);
    }
  }
  return delivered;
}
