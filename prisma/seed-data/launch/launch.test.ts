import { describe, expect, it } from "vitest";
import { evaluateProblem } from "../../../src/modules/problems/quality";
import { findPossibleSecrets } from "../../../src/modules/problems/secrets";
import { validateTemplateValues } from "../../../src/modules/problems/template-fields";
import { starterProblems } from "./index";
import { categories, slugify, technologies } from "../taxonomy";
import { templates } from "../templates";

const all = starterProblems.flatMap((g) => g.problems.map((p) => ({ ...p, domain: g.domain })));
const techSlugs = new Set(technologies.map(([name]) => slugify(name)));
const categorySlugs = new Set(categories.map((c) => c.slug));

describe("launch content (Blueprint C4)", () => {
  it("has 50–100 problems, split across Software Engineering and AI/ML", () => {
    expect(all.length).toBeGreaterThanOrEqual(50);
    expect(all.length).toBeLessThanOrEqual(100);
    for (const g of starterProblems) expect(g.problems.length).toBeGreaterThanOrEqual(25);
  });

  it("uses unique keys and titles", () => {
    expect(new Set(all.map((p) => p.key)).size).toBe(all.length);
    expect(new Set(all.map((p) => p.title.toLowerCase())).size).toBe(all.length);
  });

  it("varies problem types, difficulty and effort", () => {
    expect(new Set(all.map((p) => p.category)).size).toBeGreaterThanOrEqual(5);
    expect(new Set(all.map((p) => p.difficulty)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(all.map((p) => p.effort)).size).toBe(4);
  });
});

describe.each(all)("$key — $title", (p) => {
  const fields = templates.find((t) => t.domainSlug === p.domain)!.fields;

  it("passes the same quality checklist as a problem posted in the UI", () => {
    const report = evaluateProblem(
      {
        title: p.title,
        summary: p.summary,
        description: p.description,
        currentBehavior: p.current,
        expectedBehavior: p.expected,
        attempted: p.attempted,
        constraints: p.constraints ?? null,
        difficulty: p.difficulty,
        estimatedEffort: p.effort,
        templateData: p.template,
        authorizationStatement: null,
        authorizationConfirmedAt: null,
        expectedOutcome: p.outcome,
        helpLevel: p.help,
        deadlineAt: null,
        criteria: p.criteria,
        technologyCount: p.tech.length,
        resourceCount: 1, // starters link to no files; the "add a resource" suggestion doesn't apply
      },
      { templateFields: fields, needsAuthorization: false, trustLevel: 3 },
    );
    expect(report.items.filter((i) => !i.ok).map((i) => i.id)).toEqual([]);
    expect(report.secrets).toEqual([]);
  });

  it("fills the domain template validly and uses only existing taxonomy", () => {
    expect(validateTemplateValues(fields, p.template, { requireAll: true }).errors).toEqual({});
    expect(Object.keys(p.template).every((k) => fields.some((f) => f.key === k))).toBe(true);
    expect(categorySlugs.has(p.category)).toBe(true);
    for (const t of p.tech) expect(techSlugs.has(t), t).toBe(true);
    expect(p.tech.length).toBeGreaterThan(0);
  });

  it("has no links or credentials that could be mistaken for real ones", () => {
    const text = [p.description, p.current, p.expected, p.attempted, p.constraints, p.outcome, ...p.criteria, ...Object.values(p.template)].join("\n");
    expect(text).not.toMatch(/https?:\/\//);
    expect(findPossibleSecrets({ all: text })).toEqual([]);
  });
});
