import "server-only";
import { LIMITS } from "@/modules/problems/constants";
import { consumeRateLimit } from "@/modules/rate-limit/service";
import { fetchIssue } from "./client";
import { issueDraft, parseIssueUrl } from "./rules";

export type IssueImport = { error: string } | { title: string; description: string; codeUrl: string };

/** Reads a public issue to pre-fill the quick problem form. Nothing is saved until the form is posted. */
export async function importIssue(userId: string, url: string): Promise<IssueImport> {
  const ref = parseIssueUrl(url);
  if (!ref) return { error: "Paste a link like https://github.com/owner/repo/issues/123." };
  const limit = await consumeRateLimit(`issue-import:${userId}`, 20, 3600);
  if (!limit.ok) return { error: "You've imported many issues. Try again later." };
  const issue = await fetchIssue(ref);
  if (!issue) return { error: "Couldn't read that issue. It must be public; GitHub may also be busy, so try again." };
  const link = `https://github.com/${ref.owner}/${ref.repo}/issues/${ref.number}`;
  return { ...issueDraft(issue, link, { title: LIMITS.title.max, description: LIMITS.description.max }), codeUrl: `https://github.com/${ref.owner}/${ref.repo}` };
}
