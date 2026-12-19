import "server-only";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { z } from "zod";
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

const runnerResultSchema = z.object({
  passed: z.boolean(),
  runtime: z.enum(["node", "python"]),
  passedCount: z.number().int().min(0),
  failedCount: z.number().int().min(0),
  durationMs: z.number().int().min(0),
  exitCode: z.number().int().nullable(),
  timedOut: z.boolean(),
  output: z.string().max(RUNNER_LIMITS.maxOutputChars + 100),
  environment: z.string().max(200),
});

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
  const parsed = runnerResultSchema.safeParse(await res.json());
  if (!parsed.success) {
    throw new Error("Remote runner returned an invalid response payload.");
  }
  return parsed.data;
}

function forceRemoveContainer(containerName: string) {
  try {
    const killer = spawn("docker", ["rm", "-f", containerName], { stdio: "ignore" });
    killer.unref();
  } catch {
    // Best-effort cleanup only.
  }
}

async function executeDocker(spec: ChallengeSpec, solverCode: string): Promise<RunnerExecutionResult> {
  const challengeDir = path.join(process.cwd(), "challenges", spec.key);
  const workDir = mkdtempSync(path.join(tmpdir(), `techsoul-run-${spec.key}-`));
  const containerName = `techsoul-run-${randomUUID()}`;
  try {
    // Ensure container user 65534:65534 (nobody) can traverse & read mounted files on Linux hosts.
    chmodSync(workDir, 0o755);
    for (const support of spec.supportFiles) {
      if (!isSafeFilename(support)) throw new Error("Invalid support filename.");
      const target = path.join(workDir, support);
      writeFileSync(target, readFileSync(path.join(challengeDir, support)));
      chmodSync(target, 0o644);
    }
    const testTarget = path.join(workDir, spec.testFile);
    writeFileSync(testTarget, readFileSync(path.join(challengeDir, spec.testFile)));
    chmodSync(testTarget, 0o644);
    // Write solver's submitted code ONLY to the designated entry file.
    const entryTarget = path.join(workDir, spec.entryFile);
    writeFileSync(entryTarget, solverCode, "utf8");
    chmodSync(entryTarget, 0o644);

    const args = buildDockerArgs(spec, workDir, containerName);
    const started = Date.now();
    const { stdout, stderr, exitCode, timedOut } = await runProcess("docker", args, RUNNER_LIMITS.timeoutMs, containerName);
    const durationMs = Date.now() - started;
    return spec.runtime === "node"
      ? parseNodeTestOutput(stdout, stderr, exitCode, durationMs, timedOut)
      : parsePythonTestOutput(stdout, stderr, exitCode, durationMs, timedOut);
  } finally {
    forceRemoveContainer(containerName);
    rmSync(workDir, { recursive: true, force: true });
  }
}

function runProcess(command: string, args: string[], timeoutMs: number, containerName: string) {
  return new Promise<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean }>((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    const outChunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      forceRemoveContainer(containerName);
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
