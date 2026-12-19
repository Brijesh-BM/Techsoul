/**
 * Standalone HTTP worker for isolated challenge verification (RUNNER_MODE="remote").
 * Deploy on a small VPS with Docker installed (never on the public Next.js web container).
 *
 *   RUNNER_SECRET="<16+ char secret>" PORT=8090 npx tsx scripts/runner-worker.ts
 */
import { timingSafeEqual } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  RUNNER_LIMITS,
  buildDockerArgs,
  getChallengeSpec,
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
    const challengeDir = path.join(process.cwd(), "challenges", spec.key);
    const workDir = mkdtempSync(path.join(tmpdir(), `techsoul-worker-${spec.key}-`));
    try {
      for (const s of spec.supportFiles) {
        writeFileSync(path.join(workDir, s), readFileSync(path.join(challengeDir, s)));
      }
      writeFileSync(path.join(workDir, spec.testFile), readFileSync(path.join(challengeDir, spec.testFile)));
      writeFileSync(path.join(workDir, spec.entryFile), code, "utf8");
      const started = Date.now();
      const result = await new Promise<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean }>((resolve, reject) => {
        const child = spawn("docker", buildDockerArgs(spec, workDir), { stdio: ["ignore", "pipe", "pipe"] });
        const out: Buffer[] = [];
        const err: Buffer[] = [];
        let timedOut = false;
        const timer = setTimeout(() => {
          timedOut = true;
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
      rmSync(workDir, { recursive: true, force: true });
    }
  } catch (err) {
    res.writeHead(500, { "Content-Type": "application/json" }).end(JSON.stringify({ error: err instanceof Error ? err.message : "Runner error" }));
  }
});

server.listen(port, () => {
  console.log(`Techsoul runner worker listening on :${port}`);
});
