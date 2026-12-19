import type { Metadata } from "next";
import { LegalDraft } from "@/components/layout/legal-draft";

export const metadata: Metadata = { title: "Terms" };

/** Draft terms (Blueprint C3, C12, E.6). Must be reviewed by a lawyer before public launch. */
export default function TermsPage() {
  return (
    <LegalDraft title="Terms of Service">
      <h2>Who can use Techsoul</h2>
      <p>You must be 18 or older. One person, one account. Keep your login details secure. Verify your email to post, comment or submit solutions.</p>

      <h2>Your content and rights</h2>
      <ul>
        <li>You keep ownership of the problems, comments and solutions you post.</li>
        <li>
          Solutions are <strong>sealed</strong>: only you, the problem creator and moderators (for safety reviews, which are logged)
          can see their contents, unless a solution is published as described below. A creator may use a solution that is not accepted <strong>only to evaluate it</strong>.
        </li>
        <li>
          When your solution is accepted, the creator receives the license you chose when you submitted it — MIT, CC BY 4.0,
          Apache-2.0 or a creator-only, non-exclusive private-use license. The grant is recorded with the acceptance and
          does not change later.
        </li>
        <li>A solution accepted on a public problem is published automatically, including its files; you can unpublish it at any time. Other solutions may be published by you after the problem is resolved or closed, which is optional and off by default. Published solutions keep the same license.</li>
        <li>Each submission records the version of these terms it was made under. Changes never apply retroactively.</li>
      </ul>

      <h2>Reviews and disputes</h2>
      <ul>
        <li>Creators review solutions against their published acceptance criteria. Rejections need written feedback.</li>
        <li>A rejected solution can be appealed once within 7 days; the creator has 7 days to respond. Unanswered appeals are recorded.</li>
        <li>Creators’ acceptance rates, review times and unanswered submissions are shown publicly as a track record.</li>
      </ul>

      <h2>Acceptable use</h2>
      <ul>
        <li>No spam, fake problems, harassment, malware or content you don’t have the right to share.</li>
        <li>Security problems must be authorized by the owner of the target and clearly scoped.</li>
        <li>Disclose AI use in every solution. Undisclosed AI-generated content can be reported.</li>
        <li>Don’t post secrets such as API keys, passwords or private customer data.</li>
        <li>Uploaded files are checked but never executed by Techsoul. Run other people’s code only in a sandbox.</li>
      </ul>

      <h2>Moderation</h2>
      <p>
        Anyone can report content. Moderators may hide content, keep it for the record, and suspend accounts. Every
        moderation action is logged. Removed content costs its author reputation, which is restored if the decision is reversed.
      </p>

      <h2>Rewards</h2>
      <p>Techsoul is free. Reputation, badges and portfolios have no monetary value. Paid rewards, if added later, will have separate terms.</p>
    </LegalDraft>
  );
}
