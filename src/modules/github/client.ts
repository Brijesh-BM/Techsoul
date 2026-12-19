import "server-only";
import { summarizeChecks, sensitiveFiles, type CodeRef, type GithubSnapshot, type IssueRef, type RepoRef } from "./rules";

const API = "https://api.github.com";

/**
 * Reads public data only, without a token (GitHub allows 60 requests an hour per server address).
 * Returns null on any failure: GitHub being slow or down never blocks the person's own work.
 */
async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "techsoul", "X-GitHub-Api-Version": "2022-11-28" },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

const base = (r: RepoRef) => `/repos/${r.owner}/${r.repo}`;

export async function fetchIssue(ref: IssueRef) {
  const issue = await get<{ title?: string; body?: string | null; pull_request?: unknown }>(`${base(ref)}/issues/${ref.number}`);
  if (!issue?.title || issue.pull_request) return null;
  return { title: issue.title, body: issue.body ?? null };
}

/** The commit a pull request or commit link points at right now, with its checks. */
export async function fetchCodeSnapshot(ref: CodeRef): Promise<{ commitSha: string; snapshot: GithubSnapshot } | null> {
  let sha: string;
  let files: { filename: string }[] | null;
  let total = 0;
  if (ref.type === "pull") {
    const pull = await get<{ head?: { sha?: string }; changed_files?: number }>(`${base(ref)}/pulls/${ref.number}`);
    if (!pull?.head?.sha) return null;
    sha = pull.head.sha;
    total = pull.changed_files ?? 0;
    files = await get(`${base(ref)}/pulls/${ref.number}/files?per_page=100`);
  } else {
    const commit = await get<{ sha?: string; files?: { filename: string }[] }>(`${base(ref)}/commits/${ref.sha}`);
    if (!commit?.sha) return null;
    sha = commit.sha;
    files = commit.files ?? null;
    total = files?.length ?? 0;
  }
  if (!/^[0-9a-f]{40}$/.test(sha)) return null;
  const checks = await get<{ check_runs?: { status: string; conclusion: string | null }[] }>(`${base(ref)}/commits/${sha}/check-runs?per_page=100`);
  return {
    commitSha: sha,
    snapshot: {
      checks: checks?.check_runs ? summarizeChecks(checks.check_runs) : null,
      sensitiveFiles: sensitiveFiles((files ?? []).map((f) => f.filename)),
      filesTruncated: !files || total > files.length,
    },
  };
}
