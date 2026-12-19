import "server-only";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { env } from "@/lib/env";
import {
  RUNNER_LIMITS,
  buildDockerArgs,
  isSafeFilename,
  parseNodeTestOutput,
  parsePythonTestOutput,
  type ChallengeSpec,
  type RunnerExecutionResult,
} from "./rules";

export type RunnerAvailability = { enabled: true; mode: "docker" | "remote" } | { enabled: false; reason: string };

export function getRunnerAvailability(): RunnerAvailability {
  if (env.RUNNER_MODE === "docker") return { enabled: true, mode: "docker" };
  if (env.RUNNER_MODE === "remote" && env.RUNNER_URL && env.RUNNER_SECRET) return { enabled: true, mode: "remote" };
  return {
    enabled: false,
    reason: "Automated code runner is not enabled on this server (set RUNNER_MODE=docker or RUNNER_MODE=remote).",
  };
}

/**
 * Executes submitted solution code against the canonical read-only challenge test suite.
 * Never executes untrusted code directly inside the Next.js server process.
 */
export async function executeChallenge(spec: ChallengeSpec, solverCode: string): Promise<RunnerExecutionResult> {
  const availability = getRunnerAvailability();
  if (!availability.enabled) {
    throw new Error(availability.reason);
  }
  if (Buffer.byteLength(solverCode, "utf8") > RUNNER_LIMITS.maxCodeBytes) {
    throw new Error(`Submission code exceeds ${RUNNER_LIMITS.maxCodeBytes / 1024} KB limit.`);
  }
  if (!isSafeFilename(spec.entryFile) || !isSafeFilename(spec.testFile)) {
    throw new Error("Invalid challenge file specification.");
  }

  if (availability.mode === "remote") {
    return executeRemote(spec, solverCode);
  }
  return executeDocker(spec, solverCode);
}

async function executeRemote(spec: ChallengeSpec, solverCode: string): Promise<RunnerExecutionResult> {
  const res = await fetch(env.RUNNER_URL!, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.RUNNER_SECRET!}`,
    },
    body: JSON.stringify({ challengeKey: spec.key, code: solverCode }),
    signal: AbortSignal.timeout(RUNNER_LIMITS.timeoutMs + 5_000),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Remote runner error (${res.status}): ${text.slice(0, 200)}`);
  }
  return (await res.json()) as RunnerExecutionResult;
}

async function executeDocker(spec: ChallengeSpec, solverCode: string): Promise<RunnerExecutionResult> {
  const challengeDir = path.join(process.cwd(), "challenges", spec.key);
  const workDir = mkdtempSync(path.join(tmpdir(), `techsoul-run-${spec.key}-`));
  try {
    // Write canonical read-only support files and test file first.
    for (const support of spec.supportFiles) {
      if (!isSafeFilename(support)) throw new Error("Invalid support filename.");
      writeFileSync(path.join(workDir, support), readFileSync(path.join(challengeDir, support)));
    }
    writeFileSync(path.join(workDir, spec.testFile), readFileSync(path.join(challengeDir, spec.testFile)));
    // Write solver's submitted code ONLY to the designated entry file.
    writeFileSync(path.join(workDir, spec.entryFile), solverCode, "utf8");

    const args = buildDockerArgs(spec, workDir);
    const started = Date.now();
    const { stdout, stderr, exitCode, timedOut } = await runProcess("docker", args, RUNNER_LIMITS.timeoutMs);
    const durationMs = Date.now() - started;
    return spec.runtime === "node"
      ? parseNodeTestOutput(stdout, stderr, exitCode, durationMs, timedOut)
      : parsePythonTestOutput(stdout, stderr, exitCode, durationMs, timedOut);
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

function runProcess(command: string, args: string[], timeoutMs: number) {
  return new Promise<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean }>((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    const outChunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    child.stdout.on("data", (d: Buffer) => outChunks.push(d));
    child.stderr.on("data", (d: Buffer) => errChunks.push(d));
    child.once("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.once("close", (exitCode) => {
      clearTimeout(timer);
      resolve({
        stdout: Buffer.concat(outChunks).toString("utf8"),
        stderr: Buffer.concat(errChunks).toString("utf8"),
        exitCode,
        timedOut,
      });
    });
  });
}
