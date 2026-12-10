import type { Metadata } from "next";
import { LegalDraft } from "@/components/layout/legal-draft";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalDraft title="Terms of Service">
      <h2>Who can use Techsoul</h2>
      <p>You must be 18 or older. One person, one account. Keep your login details secure.</p>
      <h2>Your content</h2>
      <ul>
        <li>You keep ownership of the problems, comments and solutions you post.</li>
        <li>
          Solutions are visible only to you and the problem creator until the problem is resolved. A creator may use a
          solution that is not accepted only to evaluate it.
        </li>
        <li>
          When your solution is accepted, the creator receives the license you chose when you submitted it (by
          default MIT for code and CC BY 4.0 for documents and media).
        </li>
      </ul>
      <h2>Acceptable use</h2>
      <ul>
        <li>No spam, fake problems, harassment, malware or content you don’t have the right to share.</li>
        <li>Security problems must be authorized by the owner of the target and clearly scoped.</li>
        <li>Disclose when a solution was substantially generated with AI tools.</li>
        <li>Don’t post secrets such as API keys, passwords or private customer data.</li>
      </ul>
      <h2>Changes</h2>
      <p>If these terms change, the new version applies only to content posted afterwards.</p>
    </LegalDraft>
  );
}
