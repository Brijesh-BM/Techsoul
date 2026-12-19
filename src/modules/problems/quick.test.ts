import { describe, expect, it } from "vitest";
import { evaluateProblem, type ProblemDraft } from "./quality";
import { QUICK_CRITERION, QUICK_OUTCOME, quickSummary } from "./quick";

const draft: ProblemDraft = {
  isQuick: true,
  title: "Export request times out after 30 seconds",
  summary: "",
  description: "The CSV export endpoint returns a gateway timeout for accounts with more than a few thousand rows, but works locally.",
  currentBehavior: "",
  expectedBehavior: "",
  attempted: "Raised the proxy timeout and asked an AI assistant.",
  constraints: null,
  difficulty: null,
  estimatedEffort: "UNDER_2_HOURS",
  templateData: {},
  authorizationStatement: null,
  authorizationConfirmedAt: null,
  expectedOutcome: QUICK_OUTCOME,
  helpLevel: "EXPLANATION",
  deadlineAt: null,
  criteria: [QUICK_CRITERION],
  technologyCount: 0,
  resourceCount: 0,
};
const check = (p: ProblemDraft) => evaluateProblem(p, { templateFields: [{ key: "env", label: "Environment", type: "text", required: true }], needsAuthorization: false, trustLevel: 1 });
const failing = (p: ProblemDraft) => check(p).items.filter((i) => i.level === "required" && !i.ok).map((i) => i.id);

describe("quick problems", () => {
  it("publish with the short set of fields", () => {
    expect(failing(draft)).toEqual([]);
  });

  it("still need a real description and what was tried", () => {
    expect(failing({ ...draft, description: "It breaks.", attempted: "" })).toEqual(["description", "attempted"]);
  });

  it("must meet the full checklist once they ask for more than an explanation", () => {
    expect(failing({ ...draft, helpLevel: "TECHNICAL_SOLUTION" })).toEqual(["summary", "behavior", "template"]);
  });

  it("builds a card summary without code blocks", () => {
    expect(quickSummary("It fails.\n```\nstack trace\n```\nOnly in production.")).toBe("It fails. Only in production.");
    expect(quickSummary("a".repeat(400))).toHaveLength(280);
  });
});
