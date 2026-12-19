/**
 * Automated challenge verification runner rules. Pure module (safe in client components & unit tests).
 * Maps practice challenge problem IDs (`challenge-<key>`) to their runtime, canonical entry file,
 * and immutable test file.
 */

export type RunnerRuntime = "node" | "python";

export type ChallengeSpec = {
  key: string;
  runtime: RunnerRuntime;
  /** The file the solver edits/submits (canonical test suite imports this). */
  entryFile: string;
  /** Additional read-only support files shipped with the challenge (never overwritten by solver). */
  supportFiles: readonly string[];
  /** Canonical test file executed by the runner (never writable by solver). */
  testFile: string;
};

export const RUNNER_LIMITS = {
  timeoutMs: 15_000,
  maxCodeBytes: 128 * 1024,
  maxOutputChars: 1600,
  runsPerHourPerUser: 10,
} as const;

export const CHALLENGE_SPECS: Readonly<Record<string, ChallengeSpec>> = {
  "async-batch-loader": { key: "async-batch-loader", runtime: "node", entryFile: "loader.mjs", supportFiles: [], testFile: "loader.test.mjs" },
  "circuit-breaker": { key: "circuit-breaker", runtime: "node", entryFile: "breaker.mjs", supportFiles: [], testFile: "breaker.test.mjs" },
  "classification-metrics": { key: "classification-metrics", runtime: "python", entryFile: "metrics.py", supportFiles: [], testFile: "test_metrics.py" },
  "confusion-matrix-calibration": { key: "confusion-matrix-calibration", runtime: "python", entryFile: "calibration.py", supportFiles: [], testFile: "test_calibration.py" },
  "connection-pool-leak": { key: "connection-pool-leak", runtime: "node", entryFile: "pool.mjs", supportFiles: [], testFile: "pool.test.mjs" },
  "cosine-similarity-search": { key: "cosine-similarity-search", runtime: "python", entryFile: "search.py", supportFiles: [], testFile: "test_search.py" },
  "early-stopping-and-schedule": { key: "early-stopping-and-schedule", runtime: "python", entryFile: "train.py", supportFiles: [], testFile: "test_train.py" },
  "logistic-regression-training": { key: "logistic-regression-training", runtime: "python", entryFile: "model.py", supportFiles: [], testFile: "test_model.py" },
  "n-plus-one-feed": { key: "n-plus-one-feed", runtime: "node", entryFile: "feed.mjs", supportFiles: ["db.mjs"], testFile: "feed.test.mjs" },
  "non-max-suppression": { key: "non-max-suppression", runtime: "python", entryFile: "nms.py", supportFiles: [], testFile: "test_nms.py" },
  "padding-mask-pooling": { key: "padding-mask-pooling", runtime: "python", entryFile: "pooling.py", supportFiles: [], testFile: "test_pooling.py" },
  "retrieval-chunking": { key: "retrieval-chunking", runtime: "python", entryFile: "chunker.py", supportFiles: [], testFile: "test_chunker.py" },
  "retry-with-backoff": { key: "retry-with-backoff", runtime: "node", entryFile: "retry.mjs", supportFiles: [], testFile: "retry.test.mjs" },
  "sliding-rate-limiter": { key: "sliding-rate-limiter", runtime: "node", entryFile: "limiter.mjs", supportFiles: [], testFile: "limiter.test.mjs" },
  "softmax-numerical-stability": { key: "softmax-numerical-stability", runtime: "python", entryFile: "softmax.py", supportFiles: [], testFile: "test_softmax.py" },
  "stable-pagination": { key: "stable-pagination", runtime: "node", entryFile: "feed.mjs", supportFiles: [], testFile: "feed.test.mjs" },
  "streaming-csv-parser": { key: "streaming-csv-parser", runtime: "node", entryFile: "csv.mjs", supportFiles: [], testFile: "csv.test.mjs" },
  "token-bucket-limiter": { key: "token-bucket-limiter", runtime: "node", entryFile: "bucket.mjs", supportFiles: [], testFile: "bucket.test.mjs" },
  "train-test-leakage": { key: "train-test-leakage", runtime: "python", entryFile: "prepare.py", supportFiles: [], testFile: "test_prepare.py" },
  "ttl-lru-cache": { key: "ttl-lru-cache", runtime: "node", entryFile: "cache.mjs", supportFiles: [], testFile: "cache.test.mjs" },
  "webhook-idempotency": { key: "webhook-idempotency", runtime: "node", entryFile: "webhook.mjs", supportFiles: ["store.mjs"], testFile: "webhook.test.mjs" },
};

const CHALLENGE_PREFIX = "challenge-";

/** Returns the challenge key for a seeded practice challenge problem ID, or null. */
export function challengeKeyFromProblemId(problemId: string): string | null {
  if (!problemId.startsWith(CHALLENGE_PREFIX)) return null;
  const key = problemId.slice(CHALLENGE_PREFIX.length);
  return Object.hasOwn(CHALLENGE_SPECS, key) ? key : null;
}

export function getChallengeSpec(problemIdOrKey: string): ChallengeSpec | null {
  const key = problemIdOrKey.startsWith(CHALLENGE_PREFIX) ? challengeKeyFromProblemId(problemIdOrKey) : problemIdOrKey;
  return key && Object.hasOwn(CHALLENGE_SPECS, key) ? CHALLENGE_SPECS[key] : null;
}

/** Strict filename guard: single segment, no traversal, safe characters only. */
export function isSafeFilename(name: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/.test(name) && !name.includes("..");
}

export type RunnerExecutionResult = {
  passed: boolean;
  runtime: RunnerRuntime;
  passedCount: number;
  failedCount: number;
  durationMs: number;
  exitCode: number | null;
  timedOut: boolean;
  output: string;
  environment: string;
};

/** Truncate raw stdout/stderr safely for database storage and UI display. */
export function clipOutput(text: string, max = RUNNER_LIMITS.maxOutputChars): string {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max)}\n… (output truncated)`;
}

/** Parses `node --test` output into structured pass/fail counts. */
export function parseNodeTestOutput(stdout: string, stderr: string, exitCode: number | null, durationMs: number, timedOut = false): RunnerExecutionResult {
  const combined = `${stdout}\n${stderr}`.trim();
  const passMatch = combined.match(/(?:^|\n)[ℹ#]\s*pass\s+(\d+)/m);
  const failMatch = combined.match(/(?:^|\n)[ℹ#]\s*fail\s+(\d+)/m);
  const passedCount = passMatch ? Number(passMatch[1]) : 0;
  const failedCount = failMatch ? Number(failMatch[1]) : exitCode === 0 ? 0 : 1;
  const passed = !timedOut && exitCode === 0 && failedCount === 0;
  return {
    passed,
    runtime: "node",
    passedCount,
    failedCount,
    durationMs,
    exitCode,
    timedOut,
    output: clipOutput(timedOut ? `Execution timed out after ${RUNNER_LIMITS.timeoutMs / 1000}s.\n${combined}` : combined),
    environment: "Techsoul Docker Runner (node:22-alpine, --network=none, 256MB)",
  };
}

/** Parses Python `unittest` output into structured pass/fail counts. */
export function parsePythonTestOutput(stdout: string, stderr: string, exitCode: number | null, durationMs: number, timedOut = false): RunnerExecutionResult {
  const combined = `${stdout}\n${stderr}`.trim();
  const ranMatch = combined.match(/Ran\s+(\d+)\s+tests?/i);
  const total = ranMatch ? Number(ranMatch[1]) : 0;
  const failMatch = combined.match(/failures=(\d+)/i);
  const errMatch = combined.match(/errors=(\d+)/i);
  const failedCount = (failMatch ? Number(failMatch[1]) : 0) + (errMatch ? Number(errMatch[1]) : 0);
  const passedCount = Math.max(0, total - failedCount);
  const passed = !timedOut && exitCode === 0 && total > 0 && failedCount === 0;
  return {
    passed,
    runtime: "python",
    passedCount,
    failedCount: passed ? 0 : Math.max(failedCount, 1),
    durationMs,
    exitCode,
    timedOut,
    output: clipOutput(timedOut ? `Execution timed out after ${RUNNER_LIMITS.timeoutMs / 1000}s.\n${combined}` : combined),
    environment: "Techsoul Docker Runner (python:3.12-alpine, --network=none, 256MB)",
  };
}

/** Builds locked-down Docker CLI arguments for executing untrusted challenge code safely. */
export function buildDockerArgs(spec: ChallengeSpec, workDir: string, containerName?: string): string[] {
  const image = spec.runtime === "node" ? "node:22-alpine" : "python:3.12-alpine";
  const envArgs = spec.runtime === "python" ? ["-e", "PYTHONDONTWRITEBYTECODE=1"] : [];
  const command =
    spec.runtime === "node"
      ? ["node", "--test", `/work/${spec.testFile}`]
      : ["python3", "-m", "unittest", "discover", "-s", "/work", "-p", spec.testFile];
  return [
    "run",
    "--rm",
    ...(containerName ? ["--name", containerName] : []),
    "--network=none",
    "--memory=256m",
    "--memory-swap=256m",
    "--cpus=0.5",
    "--pids-limit=64",
    "--read-only",
    "--tmpfs=/tmp:rw,noexec,nosuid,size=32m",
    "--security-opt=no-new-privileges",
    "--user=65534:65534",
    ...envArgs,
    "-v",
    `${workDir}:/work:ro`,
    "-w",
    "/work",
    image,
    ...command,
  ];
}

/** Formats a RunnerExecutionResult into the concise text stored in VerificationRecord.method. */
export function formatVerificationMethod(spec: ChallengeSpec, result: RunnerExecutionResult): string {
  const status = result.timedOut
    ? "TIMED OUT"
    : result.passed
      ? `PASSED (${result.passedCount} passed, 0 failed)`
      : `FAILED (${result.passedCount} passed, ${result.failedCount} failed)`;
  const header = `Automated canonical test run for ${spec.key} (${spec.testFile}): ${status} in ${result.durationMs}ms.`;
  return result.output ? `${header}\n\n${result.output}` : header;
}
