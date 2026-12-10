import { describe, expect, it } from "vitest";
import { evaluateProblem, type ProblemDraft } from "./quality";
import { findPossibleSecrets } from "./secrets";
import type { TemplateField } from "./template-fields";

const fields: TemplateField[] = [
  { key: "model", label: "Model", type: "text", required: true },
  { key: "notes", label: "Notes", type: "textarea", required: false },
];

const complete: ProblemDraft = {
  title: "YOLOv8 misses small defects on PCB images",
  summary: "Detection works for large defects but misses solder bridges under 2 mm on our dataset.",
  description: "We trained YOLOv8n on 4,000 labelled PCB images. ".repeat(4),
  currentBehavior: "Recall for solder bridges is 0.41.",
  expectedBehavior: "Recall for solder bridges should be at least 0.8.",
  attempted: "Tried higher input resolution (1280) and asked ChatGPT for augmentation ideas.",
  constraints: null,
  difficulty: "ADVANCED",
  estimatedEffort: "ONE_TO_THREE_DAYS",
  templateData: { model: "YOLOv8n" },
  authorizationStatement: null,
  authorizationConfirmedAt: null,
  expectedOutcome: "A training recipe that detects solder bridges reliably.",
  helpLevel: "TECHNICAL_SOLUTION",
  deadlineAt: null,
  criteria: ["Recall ≥ 0.80 on the provided validation set"],
  technologyCount: 2,
  resourceCount: 1,
};

const ctx = { templateFields: fields, needsAuthorization: false, trustLevel: 1 };
const failing = (r: ReturnType<typeof evaluateProblem>) => r.items.filter((i) => !i.ok).map((i) => i.id);

describe("quality checklist (Blueprint C10, D.2)", () => {
  it("allows publishing a complete problem", () => {
    const r = evaluateProblem(complete, ctx);
    expect(failing(r)).toEqual([]);
    expect(r.canPublish).toBe(true);
  });

  it("blocks publishing when required items are missing", () => {
    const r = evaluateProblem({ ...complete, attempted: "", criteria: [], estimatedEffort: null, templateData: {} }, ctx);
    expect(failing(r)).toEqual(expect.arrayContaining(["attempted", "criteria", "effort", "template"]));
    expect(r.canPublish).toBe(false);
  });

  it("only suggests (does not block) for missing resources, difficulty and unmeasurable criteria", () => {
    const r = evaluateProblem({ ...complete, resourceCount: 0, difficulty: null, criteria: ["It should work nicely"] }, ctx);
    expect(failing(r)).toEqual(["difficulty", "measurable", "resources"]);
    expect(r.canPublish).toBe(true);
  });

  it("requires a confirmed authorization statement for security problems", () => {
    const security = { ...ctx, needsAuthorization: true };
    expect(failing(evaluateProblem(complete, security))).toContain("authorization");
    const statement = "I own staging.example.test; only that host is in scope; testing is authorized by our CTO in writing.";
    expect(evaluateProblem({ ...complete, authorizationStatement: statement, authorizationConfirmedAt: new Date() }, security).canPublish).toBe(true);
  });

  it("requires trust level 2 for complete implementation requests", () => {
    const p = { ...complete, helpLevel: "COMPLETE_IMPLEMENTATION" as const };
    expect(evaluateProblem(p, ctx).canPublish).toBe(false);
    expect(evaluateProblem(p, { ...ctx, trustLevel: 2 }).canPublish).toBe(true);
  });

  it("rejects a deadline in the past", () => {
    const now = new Date("2026-12-10T00:00:00Z");
    expect(evaluateProblem({ ...complete, deadlineAt: new Date("2026-12-01") }, { ...ctx, now }).canPublish).toBe(false);
  });
});

describe("secret warning", () => {
  it.each([
    ["AWS key", "aws_access_key_id = AKIAIOSFODNN7EXAMPLE"],
    ["GitHub token", "token ghp_aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789"],
    ["private key", "-----BEGIN OPENSSH PRIVATE KEY-----"],
    ["password", 'DB_PASSWORD="s3cr3t-Pa55"'],
    ["connection string", "postgres://admin:hunter22@db.internal:5432/app"],
  ])("detects a %s", (_name, text) => {
    expect(findPossibleSecrets({ Description: text })).not.toEqual([]);
  });

  it.each(["password: ********", "API_KEY=your-api-key", "Set the password in the .env file", "token = ${TOKEN}"])(
    "ignores placeholder %j",
    (text) => expect(findPossibleSecrets({ Description: text })).toEqual([]),
  );

  it("feeds the checklist report without blocking publishing", () => {
    const r = evaluateProblem({ ...complete, constraints: "api_key=sk-proj-abcdefghijklmnopqrstuvwxyz0123456789" }, ctx);
    expect(r.secrets.map((s) => s.field)).toContain("Constraints");
    expect(r.canPublish).toBe(true);
  });
});
