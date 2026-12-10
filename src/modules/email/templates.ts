import type { EmailMessage } from "./mailer";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Minimal, accessible HTML email in the Techsoul style (white, near-black, one green accent). */
function layout({ heading, intro, actionLabel, actionUrl, outro }: {
  heading: string;
  intro: string;
  actionLabel: string;
  actionUrl: string;
  outro: string;
}) {
  return `<!doctype html><html><body style="margin:0;background:#f7f7f7;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#171717">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border:1px solid #e5e5e5;border-radius:8px">
<tr><td style="padding:28px 28px 8px;font-size:17px;font-weight:600">Techsoul</td></tr>
<tr><td style="padding:8px 28px;font-size:20px;font-weight:600">${escapeHtml(heading)}</td></tr>
<tr><td style="padding:8px 28px;font-size:14px;line-height:1.6;color:#404040">${escapeHtml(intro)}</td></tr>
<tr><td style="padding:16px 28px"><a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;padding:10px 18px;border-radius:6px">${escapeHtml(actionLabel)}</a></td></tr>
<tr><td style="padding:8px 28px 28px;font-size:13px;line-height:1.6;color:#737373">${escapeHtml(outro)}<br><br>If the button doesn't work, paste this link into your browser:<br><span style="word-break:break-all;color:#527d5b">${escapeHtml(actionUrl)}</span></td></tr>
</table></td></tr></table></body></html>`;
}

export function verificationEmail(to: string, name: string, url: string): EmailMessage {
  const intro = `Hi ${name}, confirm this email address to start posting problems and submitting solutions on Techsoul.`;
  const outro = "This link expires in 24 hours. If you didn't create a Techsoul account, you can ignore this email.";
  return {
    to,
    subject: "Verify your email for Techsoul",
    text: `${intro}\n\nVerify your email: ${url}\n\n${outro}`,
    html: layout({ heading: "Verify your email", intro, actionLabel: "Verify email", actionUrl: url, outro }),
  };
}

export function passwordResetEmail(to: string, name: string, url: string): EmailMessage {
  const intro = `Hi ${name}, we received a request to reset the password for your Techsoul account.`;
  const outro =
    "This link expires in 1 hour and can be used once. If you didn't ask for this, ignore this email — your password stays the same.";
  return {
    to,
    subject: "Reset your Techsoul password",
    text: `${intro}\n\nReset your password: ${url}\n\n${outro}`,
    html: layout({ heading: "Reset your password", intro, actionLabel: "Choose a new password", actionUrl: url, outro }),
  };
}

export function passwordChangedEmail(to: string, name: string, settingsUrl: string): EmailMessage {
  const intro = `Hi ${name}, the password for your Techsoul account was just changed and other devices were signed out.`;
  const outro = "If this wasn't you, reset your password immediately and contact support.";
  return {
    to,
    subject: "Your Techsoul password was changed",
    text: `${intro}\n\n${outro}\n\n${settingsUrl}`,
    html: layout({ heading: "Password changed", intro, actionLabel: "Review account", actionUrl: settingsUrl, outro }),
  };
}
