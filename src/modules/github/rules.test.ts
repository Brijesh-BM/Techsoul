import { describe, expect, it } from "vitest";
import { issueDraft, parseCodeUrl, parseIssueUrl, readSnapshot, sensitiveFiles, summarizeChecks } from "./rules";

describe("GitHub links", () => {
  it("reads issues, pull requests and commits", () => {
    expect(parseIssueUrl("https://github.com/acme/shop/issues/12")).toEqual({ owner: "acme", repo: "shop", number: 12 });
    expect(parseCodeUrl("https://github.com/acme/shop/pull/3/files")).toMatchObject({ type: "pull", number: 3 });
    expect(parseCodeUrl("https://github.com/acme/shop/commit/ABCDEF1")).toMatchObject({ type: "commit", sha: "abcdef1" });
  });

  it("ignores anything that isn't a plain github.com link", () => {
    for (const url of [
      "http://github.com/a/b/issues/1",
      "https://github.com.evil.test/a/b/issues/1",
      "https://user@github.com/a/b/issues/1",
      "https://github.com:8443/a/b/issues/1",
      "https://github.com/a/b",
      "not a url",
    ]) {
      expect(parseIssueUrl(url), url).toBeNull();
      expect(parseCodeUrl(url), url).toBeNull();
    }
  });

  it("counts checks and flags changes to tests and CI", () => {
    const runs = [
      { status: "completed", conclusion: "success" },
      { status: "completed", conclusion: "failure" },
      { status: "completed", conclusion: "skipped" },
      { status: "in_progress", conclusion: null },
    ];
    expect(summarizeChecks(runs)).toEqual({ passed: 1, failed: 1, pending: 1 });
    expect(sensitiveFiles(["src/app.ts", ".github/workflows/ci.yml", "tests/a.py", "src/a.test.ts", "pkg/x_test.go", "src/contest.ts"])).toEqual([
      ".github/workflows/ci.yml", "tests/a.py", "src/a.test.ts", "pkg/x_test.go",
    ]);
    expect(readSnapshot({ nonsense: true })).toBeNull();
  });

  it("drafts a problem from an issue without the template comments", () => {
    const draft = issueDraft({ title: " Crash ", body: "<!-- fill this in -->\r\nIt crashes." }, "https://github.com/a/b/issues/1", { title: 120, description: 60 });
    expect(draft.title).toBe("Crash");
    expect(draft.description).toBe("It crashes.\n\nImported from https://github.com/a/b/issues/1".slice(0, 60));
  });
});
