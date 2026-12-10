import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/lib/env";

export type EmailMessage = { to: string; subject: string; text: string; html: string };

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.SMTP_HOST || !env.SMTP_PORT) return null;
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER && env.SMTP_PASSWORD ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
  });
  return transporter;
}

/**
 * Send a transactional email. In development, mail goes to Mailpit (http://localhost:8025).
 * Without SMTP configured outside production, the message is logged instead of failing.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const transport = getTransporter();
  if (!transport) {
    if (env.NODE_ENV === "production") throw new Error("SMTP is not configured");
    console.info(`[email] (no SMTP configured) to=${message.to} subject="${message.subject}"\n${message.text}`);
    return;
  }
  await transport.sendMail({
    from: env.EMAIL_FROM ?? "Techsoul <no-reply@techsoul.local>",
    ...message,
  });
}
