import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateProblem } from "../../src/modules/problems/quality";
import { challenges, readme, toProblem } from "./challenges";
import { templates } from "./templates";
import { zip } from "./zip";

const root = path.join(__dirname, "..", "..", "challenges");

describe("practice challenges", () => {
  it("match the folders one to one, each with a test file", () => {
    const folders = readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith(".")).map((e) => e.name);
    expect(challenges.map((c) => c.key).sort()).toEqual(folders.sort());
    expect(challenges).toHaveLength(21);
    for (const key of folders) expect(readdirSync(path.join(root, key)).some((f) => /(^test_.*\.py|\.test\.mjs)$/.test(f)), key).toBe(true);
    expect(existsSync(path.join(root, "README.md"))).toBe(true);
  });

  it("pass the same quality checklist as posted problems", () => {
    for (const c of challenges) {
      const p = toProblem(c);
      const report = evaluateProblem(
        {
          title: p.title, summary: p.summary, description: p.description, currentBehavior: p.current, expectedBehavior: p.expected,
          attempted: p.attempted, constraints: null, difficulty: p.difficulty, estimatedEffort: p.effort, templateData: p.template,
          authorizationStatement: null, authorizationConfirmedAt: null, expectedOutcome: p.outcome, helpLevel: p.help, deadlineAt: null,
          criteria: p.criteria, technologyCount: p.tech.length, resourceCount: 1,
        },
        { templateFields: templates.find((t) => t.domainSlug === c.domain)!.fields, needsAuthorization: false, trustLevel: 3 },
      );
      expect([c.key, report.items.filter((i) => !i.ok && i.level === "required").map((i) => i.id), report.secrets]).toEqual([c.key, [], []]);
      expect(readme(c)).toContain(c.title);
    }
  });

  it("zips files with a valid directory", () => {
    const out = zip([{ name: "a/b.txt", data: Buffer.from("hello") }]);
    expect(out.readUInt32LE(0)).toBe(0x04034b50);
    expect(out.readUInt32LE(out.length - 22)).toBe(0x06054b50);
    expect(out.readUInt16LE(out.length - 12)).toBe(1);
  });
});
