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
  /** One or two sentences. */
  body: string;
  /** Relative link to open, e.g. /solutions/abc. */
  url: string;
  /** Also send an email (important events only). */
  email?: boolean;
};

/**
 * The single entry point for telling a user something happened (v1 §15).
 * Never throws: a failed notification must not break the action that caused it.
 * Call it inside `after()` so the request isn't delayed.
 */
export async function notify(input: NotifyInput | NotifyInput[]): Promise<void> {
  for (const n of Array.isArray(input) ? input : [input]) {
    try {
      if (!n.email) continue;
      const user = await db.user.findUnique({
        where: { id: n.userId },
        select: { email: true, status: true, emailVerifiedAt: true, profile: { select: { displayName: true } } },
      });
      if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) continue;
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
    } catch (error) {
      console.error("notify failed", n.type, error);
    }
  }
}
