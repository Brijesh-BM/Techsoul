import type { Metadata } from "next";
import { LegalDraft } from "@/components/layout/legal-draft";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalDraft title="Privacy Policy">
      <h2>What we collect</h2>
      <ul>
        <li>Account data: email address, username, name and a securely hashed password.</li>
        <li>Profile data you choose to add: picture, headline, experience, location, links, skills and interests.</li>
        <li>Session data needed to keep you signed in, such as the device’s browser name.</li>
      </ul>
      <h2>What is public</h2>
      <p>
        Your name, username, profile picture, headline, skills and activity are public. Your email address is never
        shown. You can hide your location and links in your profile settings.
      </p>
      <h2>How we protect it</h2>
      <ul>
        <li>Passwords are hashed with Argon2id; session and email-link tokens are stored only as hashes.</li>
        <li>Profile pictures are re-encoded, which removes location and other photo metadata.</li>
        <li>We don’t sell personal data and don’t use it for advertising.</li>
      </ul>
      <h2>Your rights</h2>
      <p>
        You can correct your data anytime in your profile. Account deletion and data export arrive before public
        launch. The final policy will be reviewed for compliance with India’s Digital Personal Data Protection Act.
      </p>
    </LegalDraft>
  );
}
