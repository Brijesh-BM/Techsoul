/**
 * Standalone HTTP worker for isolated challenge verification (RUNNER_MODE="remote").
 * Deploy directly on a small Linux VPS with Docker installed (never inside the Next.js container).
 * If containerized itself, bind-mount paths must match the host Docker daemon.
 *
 *   RUNNER_SECRET="<16+ char secret>" PORT=8090 npx tsx scripts/runner-worker.ts
 */
import { randomUUID, timingSafeEqual } from "node:crypto";
import { spawn } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  RUNNER_LIMITS,
  buildDockerArgs,
  getChallengeSpec,
  isSafeFilename,
  parseNodeTestOutput,
  parsePythonTestOutput,
} from "../src/modules/runner/rules";

const secret = process.env.RUNNER_SECRET;
if (!secret || secret.length < 16) {
  throw new Error("Set RUNNER_SECRET (at least 16 characters) before starting runner-worker.");
}
const port = Number(process.env.PORT ?? 8090);

function authorized(header: string | undefined): boolean {
  const given = Buffer.from(header ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function forceRemoveContainer(containerName: string) {
  try {
    const killer = spawn("docker", ["rm", "-f", containerName], { stdio: "ignore" });
    killer.unref();
  } catch {
    // Best-effort cleanup only.
  }
}

const server = createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ ok: true }));
    return;
  }
  if (req.method !== "POST") {
    res.writeHead(405).end("Method not allowed");
    return;
  }
  if (!authorized(req.headers.authorization)) {
    res.writeHead(401).end("Unauthorized");
    return;
  }

  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > RUNNER_LIMITS.maxCodeBytes * 2) {
      res.writeHead(413).end("Payload too large");
      return;
    }
  }

  try {
    const { challengeKey, code } = JSON.parse(body) as { challengeKey?: string; code?: string };
    const spec = challengeKey ? getChallengeSpec(challengeKey) : null;
    if (!spec || typeof code !== "string") {
      res.writeHead(400).end("Invalid challengeKey or code");
      return;
    }
    if (Buffer.byteLength(code, "utf8") > RUNNER_LIMITS.maxCodeBytes) {
      res.writeHead(413).end("Code exceeds maximum size");
      return;
    }
    if (!isSafeFilename(spec.entryFile) || !isSafeFilename(spec.testFile)) {
      res.writeHead(500).end("Invalid challenge spec");
      return;
    }

    const challengeDir = path.join(process.cwd(), "challenges", spec.key);
    const workDir = mkdtempSync(path.join(tmpdir(), `techsoul-worker-${spec.key}-`));
    const containerName = `techsoul-worker-${randomUUID()}`;
    try {
      // Ensure container user 65534:65534 (nobody) can traverse & read mounted files on Linux hosts.
      chmodSync(workDir, 0o755);
      for (const s of spec.supportFiles) {
        if (!isSafeFilename(s)) throw new Error("Invalid support filename");
        const target = path.join(workDir, s);
        writeFileSync(target, readFileSync(path.join(challengeDir, s)));
        chmodSync(target, 0o644);
      }
      const testTarget = path.join(workDir, spec.testFile);
      writeFileSync(testTarget, readFileSync(path.join(challengeDir, spec.testFile)));
      chmodSync(testTarget, 0o644);
      const entryTarget = path.join(workDir, spec.entryFile);
      writeFileSync(entryTarget, code, "utf8");
      chmodSync(entryTarget, 0o644);

      const started = Date.now();
      const result = await new Promise<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean }>((resolve, reject) => {
        const child = spawn("docker", buildDockerArgs(spec, workDir, containerName), { stdio: ["ignore", "pipe", "pipe"] });
        const out: Buffer[] = [];
        const err: Buffer[] = [];
        let timedOut = false;
        const timer = setTimeout(() => {
          timedOut = true;
          forceRemoveContainer(containerName);
          child.kill("SIGKILL");
        }, RUNNER_LIMITS.timeoutMs);
        child.stdout.on("data", (d: Buffer) => out.push(d));
        child.stderr.on("data", (d: Buffer) => err.push(d));
        child.once("error", (e) => {
          clearTimeout(timer);
          reject(e);
        });
        child.once("close", (exitCode) => {
          clearTimeout(timer);
          resolve({ stdout: Buffer.concat(out).toString("utf8"), stderr: Buffer.concat(err).toString("utf8"), exitCode, timedOut });
        });
      });
      const durationMs = Date.now() - started;
      const parsed = spec.runtime === "node"
        ? parseNodeTestOutput(result.stdout, result.stderr, result.exitCode, durationMs, result.timedOut)
        : parsePythonTestOutput(result.stdout, result.stderr, result.exitCode, durationMs, result.timedOut);
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(parsed));
    } finally {
      forceRemoveContainer(containerName);
      rmSync(workDir, { recursive: true, force: true });
    }
  } catch (err) {
    res.writeHead(500, { "Content-Type": "application/json" }).end(JSON.stringify({ error: err instanceof Error ? err.message : "Runner error" }));
  }
});

server.listen(port, () => {
  console.log(`Techsoul runner worker listening on :${port}`);
});
