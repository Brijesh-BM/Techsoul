/**
 * Checks the practice challenges: every starter must FAIL its own tests, and, where a reference
 * solution exists locally (challenges/.solutions, not in git), the solution must PASS them.
 * JavaScript challenges run on this Node; Python ones use local Python, or Docker if there is none.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "challenges");
const python = ["python3", "python"].find((cmd) => spawnSync(cmd, ["-c", "import sys; sys.exit(sys.version_info < (3, 10))"]).status === 0);

function run(dir, isPython) {
  if (!isPython) return spawnSync(process.execPath, ["--test"], { cwd: dir, encoding: "utf8", timeout: 60_000 });
  const args = ["-B", "-m", "unittest"];
  if (python) return spawnSync(python, args, { cwd: dir, encoding: "utf8", timeout: 60_000 });
  return spawnSync("docker", ["run", "--rm", "--network", "none", "-v", `${dir}:/c:ro`, "-w", "/c", "python:3.13-alpine", "python", ...args], {
    encoding: "utf8",
    timeout: 120_000,
  });
}

const names = readdirSync(root, { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith("."))
  .map((e) => e.name)
  .sort();
let problems = 0;
let solved = 0;

for (const name of names) {
  const dir = path.join(root, name);
  const isPython = readdirSync(dir).some((f) => f.endsWith(".py"));
  const copy = mkdtempSync(path.join(tmpdir(), "challenge-"));
  try {
    cpSync(dir, copy, { recursive: true });
    const starter = run(copy, isPython);
    // A missing runtime must not look like a failing test.
    const ran = /(^|\n)(Ran \d+ tests|# tests \d+|ℹ tests \d+)/.test(`${starter.stdout}\n${starter.stderr}`);
    let verdict = !ran ? "DID NOT RUN" : starter.status === 0 ? "STARTER PASSES (nothing to solve)" : "starter fails";
    if (!ran || starter.status === 0) problems++;

    const solution = path.join(root, ".solutions", name);
    if (ran && existsSync(solution)) {
      cpSync(solution, copy, { recursive: true });
      const fixed = run(copy, isPython);
      if (fixed.status === 0) solved++;
      else {
        problems++;
        verdict += `, SOLUTION FAILS\n${fixed.stdout}\n${fixed.stderr}`;
      }
      if (fixed.status === 0) verdict += ", solution passes";
    }
    console.log(`${name}: ${verdict}`);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

console.log(`\n${names.length} challenges, ${solved} verified solvable, ${problems} with problems.`);
process.exitCode = problems ? 1 : 0;
