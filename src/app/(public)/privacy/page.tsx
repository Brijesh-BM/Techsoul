import type { Metadata } from "next";
import { LegalDraft } from "@/components/layout/legal-draft";

export const metadata: Metadata = { title: "Privacy" };

/** Draft privacy notice (Blueprint B.13, C12 — India's DPDP Act 2023). Must be reviewed for compliance before launch. */
export default function PrivacyPage() {
  return (
    <LegalDraft title="Privacy Notice">
      <h2>What we collect</h2>
      <ul>
        <li>Account: email, username, a hashed password (Argon2id), and when you confirmed you are 18+ and accepted the terms.</li>
        <li>GitHub, only if you use it: your GitHub account id, username, name and verified primary email. We don’t keep an access token or read private repositories.</li>
        <li>Profile: what you choose to add — name, headline, experience, location, links, skills and a profile picture (location data in photos is removed).</li>
        <li>Activity: problems, solutions, comments, bookmarks, participation, reviews, reputation and notifications.</li>
        <li>Security: active sessions (device description), rate-limit counters and an audit log of administrative and security actions.</li>
      </ul>

      <h2>What is public</h2>
      <p>
        Your profile (you can hide location and links), public problems, comments, solution titles and statuses, and
        published solutions (including accepted solutions to public problems, unless you unpublish them). Your email address is never shown. Solution contents are sealed (see the Terms). Checks
        you record on a solution are shown with your name to whoever can see that solution.
      </p>

      <h2>Why we use it</h2>
      <p>To run the platform: accounts, matching problems to skills, notifications, reviews, reputation, moderation and security. We don’t sell personal data or show ads.</p>

      <h2>Emails</h2>
      <p>Account emails (verification, password) are always sent. Emails about activity can be turned off in Settings; in-app notifications remain.</p>

      <h2>Your rights</h2>
      <ul>
        <li><strong>Access:</strong> download everything we hold about you from Settings → Your data.</li>
        <li><strong>Correction:</strong> edit your profile and content at any time.</li>
        <li>
          <strong>Erasure:</strong> delete your account from Settings. Your personal data, drafts, bookmarks and notifications are
          erased; published problems, submitted solutions and comments remain for the people who rely on them, attributed to “Deleted user”.
        </li>
      </ul>

      <h2>Storage and security</h2>
      <p>
        Data is stored in a managed database and private object storage. Files are only downloadable through short-lived,
        authorized links. This notice will be reviewed for compliance with India’s Digital Personal Data Protection Act before launch.
      </p>
    </LegalDraft>
  );
}
