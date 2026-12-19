/** Reading GitHub links and results. Pure module. */

const NAME = "[A-Za-z0-9_.-]{1,100}";
const ISSUE = new RegExp(`^/(${NAME})/(${NAME})/issues/(\\d{1,9})/?$`);
const PULL = new RegExp(`^/(${NAME})/(${NAME})/pull/(\\d{1,9})(?:/(?:files|commits|checks)?)?/?$`);
const COMMIT = new RegExp(`^/(${NAME})/(${NAME})/commit/([0-9a-fA-F]{7,40})/?$`);

export type RepoRef = { owner: string; repo: string };
export type IssueRef = RepoRef & { number: number };
export type CodeRef = (RepoRef & { type: "pull"; number: number }) | (RepoRef & { type: "commit"; sha: string });

/** The path of a plain https://github.com link, or null. Nothing else is ever fetched. */
function githubPath(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" || url.hostname !== "github.com" || url.port || url.username || url.password) return null;
    return url.pathname;
  } catch {
    return null;
  }
}

/** "." and ".." would change which API path is requested. */
const safe = (owner: string, repo: string) => !/^\.{1,2}$/.test(owner) && !/^\.{1,2}$/.test(repo);

export function parseIssueUrl(raw: string): IssueRef | null {
  const m = githubPath(raw)?.match(ISSUE);
  return m && safe(m[1]!, m[2]!) ? { owner: m[1]!, repo: m[2]!, number: Number(m[3]) } : null;
}

export function parseCodeUrl(raw: string): CodeRef | null {
  const path = githubPath(raw);
  if (!path) return null;
  const pull = path.match(PULL);
  if (pull && safe(pull[1]!, pull[2]!)) return { type: "pull", owner: pull[1]!, repo: pull[2]!, number: Number(pull[3]) };
  const commit = path.match(COMMIT);
  if (commit && safe(commit[1]!, commit[2]!)) return { type: "commit", owner: commit[1]!, repo: commit[2]!, sha: commit[3]!.toLowerCase() };
  return null;
}

export type CheckCounts = { passed: number; failed: number; pending: number };

export function summarizeChecks(runs: { status: string; conclusion: string | null }[]): CheckCounts {
  const counts = { passed: 0, failed: 0, pending: 0 };
  for (const run of runs) {
    if (run.status !== "completed") counts.pending++;
    else if (run.conclusion === "success") counts.passed++;
    else if (run.conclusion !== "neutral" && run.conclusion !== "skipped") counts.failed++;
  }
  return counts;
}

const SENSITIVE = [
  /^\.github\//,
  /(^|\/)(\.gitlab-ci\.yml|\.circleci\/.*|azure-pipelines\.yml|jenkinsfile)$/i,
  /(^|\/)(tests?|__tests__|spec|e2e)\//i,
  /\.(test|spec)\.[a-z0-9]+$/i,
  /(_test\.(go|py|rb|dart)|(^|\/)test_[^/]+\.py)$/i,
];

/** Changed files that decide whether the checks pass: a solver could have edited their own exam. */
export function sensitiveFiles(paths: string[], max = 10): string[] {
  return paths.filter((p) => SENSITIVE.some((re) => re.test(p))).slice(0, max);
}

export type GithubSnapshot = { checks: CheckCounts | null; sensitiveFiles: string[]; filesTruncated: boolean };

/** Stored JSON back into a snapshot; anything unexpected is treated as absent. */
export function readSnapshot(value: unknown): GithubSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<GithubSnapshot>;
  if (!Array.isArray(v.sensitiveFiles)) return null;
  return { checks: v.checks ?? null, sensitiveFiles: v.sensitiveFiles.map(String), filesTruncated: Boolean(v.filesTruncated) };
}

/** A problem draft from an issue. The creator edits it before posting. */
export function issueDraft(issue: { title: string; body: string | null }, url: string, limits: { title: number; description: number }) {
  const source = `\n\nImported from ${url}`;
  // HTML comments are the hidden instructions of issue templates.
  const body = (issue.body ?? "").replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n").trim();
  return { title: issue.title.trim().slice(0, limits.title), description: `${body.slice(0, limits.description - source.length)}${source}`.trim() };
}
