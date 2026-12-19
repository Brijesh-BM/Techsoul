import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CHALLENGE_SPECS,
  buildDockerArgs,
  challengeKeyFromProblemId,
  formatVerificationMethod,
  getChallengeSpec,
  isSafeFilename,
  parseNodeTestOutput,
  parsePythonTestOutput,
} from "./rules";

describe("runner rules", () => {
  it("maps seeded challenge problem IDs to specs", () => {
    expect(challengeKeyFromProblemId("challenge-webhook-idempotency")).toBe("webhook-idempotency");
    expect(challengeKeyFromProblemId("challenge-nonexistent")).toBeNull();
    expect(challengeKeyFromProblemId("starter-kafka-rebalance")).toBeNull();

    const spec = getChallengeSpec("challenge-n-plus-one-feed");
    expect(spec?.runtime).toBe("node");
    expect(spec?.entryFile).toBe("feed.mjs");
    expect(spec?.supportFiles).toEqual(["db.mjs"]);
    expect(spec?.testFile).toBe("feed.test.mjs");
  });

  it("rejects unsafe filenames and traversal attempts", () => {
    expect(isSafeFilename("webhook.mjs")).toBe(true);
    expect(isSafeFilename("../secret.env")).toBe(false);
    expect(isSafeFilename("/etc/passwd")).toBe(false);
    expect(isSafeFilename("a/b.mjs")).toBe(false);
  });

  it("parses node --test pass and fail summaries", () => {
    const pass = parseNodeTestOutput("ℹ tests 6\nℹ pass 6\nℹ fail 0\n", "", 0, 142);
    expect(pass.passed).toBe(true);
    expect(pass.passedCount).toBe(6);
    expect(pass.failedCount).toBe(0);

    const fail = parseNodeTestOutput("ℹ tests 6\nℹ pass 4\nℹ fail 2\n", "", 1, 180);
    expect(fail.passed).toBe(false);
    expect(fail.passedCount).toBe(4);
    expect(fail.failedCount).toBe(2);

    const timeout = parseNodeTestOutput("", "", null, 15000, true);
    expect(timeout.passed).toBe(false);
    expect(timeout.timedOut).toBe(true);
  });

  it("parses python unittest summaries", () => {
    const pass = parsePythonTestOutput("", "Ran 8 tests in 0.012s\n\nOK\n", 0, 210);
    expect(pass.passed).toBe(true);
    expect(pass.passedCount).toBe(8);
    expect(pass.failedCount).toBe(0);

    const fail = parsePythonTestOutput("", "Ran 8 tests in 0.019s\n\nFAILED (failures=2, errors=1)\n", 1, 250);
    expect(fail.passed).toBe(false);
    expect(fail.passedCount).toBe(5);
    expect(fail.failedCount).toBe(3);
  });

  it("builds locked-down docker args with network disabled, read-only mount, and safe python discovery", () => {
    const spec = getChallengeSpec("classification-metrics")!;
    const args = buildDockerArgs(spec, "/tmp/run-1", "techsoul-run-test");
    expect(args).toContain("--name");
    expect(args).toContain("techsoul-run-test");
    expect(args).toContain("--network=none");
    expect(args).toContain("--read-only");
    expect(args).toContain("--security-opt=no-new-privileges");
    expect(args).toContain("PYTHONDONTWRITEBYTECODE=1");
    expect(args).toContain("discover");
    expect(args).toContain("/tmp/run-1:/work:ro");
    expect(args).toContain("python:3.12-alpine");
  });

  it("formats verification method cleanly", () => {
    const spec = getChallengeSpec("ttl-lru-cache")!;
    const res = parseNodeTestOutput("ℹ pass 5\nℹ fail 0\n", "", 0, 99);
    const method = formatVerificationMethod(spec, res);
    expect(method).toContain("ttl-lru-cache");
    expect(method).toContain("PASSED (5 passed, 0 failed)");
    expect(method).toContain("99ms");
  });

  it("matches every folder in challenges/ one-to-one with CHALLENGE_SPECS", () => {
    const root = path.join(process.cwd(), "challenges");
    const folders = readdirSync(root, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
    expect(Object.keys(CHALLENGE_SPECS).sort()).toEqual(folders);
  });
});
