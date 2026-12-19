import { describe, expect, it } from "vitest";
import { canTransition, evaluateSolution, isFinal, reviewOverdue, type SolutionDraft } from "./rules";

const complete: SolutionDraft = {
  title: "Tune keepalive and stream limits",
  summary: "Deadline errors came from connection churn; keepalive and stream limits fix it under load.",
  explanation: "The root cause is connection churn under load. ".repeat(4),
  instructions: null,
  noEvidenceReason: null,
  aiDisclosure: "ASSISTED",
  licenseId: "MIT",
  changeNote: null,
  versionNumber: 1,
  artifacts: [{ isEvidence: false }, { isEvidence: true }],
  selfCheck: ["MET", "PARTIAL"],
};
const failing = (r: ReturnType<typeof evaluateSolution>) => r.items.filter((i) => !i.ok).map((i) => i.id);

describe("solution status machine (Blueprint E.2)", () => {
  it("allows the documented transitions", () => {
    expect(canTransition("DRAFT", "SUBMITTED")).toBe(true);
    expect(canTransition("SUBMITTED", "UNDER_REVIEW")).toBe(true);
    expect(canTransition("UNDER_REVIEW", "CHANGES_REQUESTED")).toBe(true);
    expect(canTransition("CHANGES_REQUESTED", "REVISED")).toBe(true);
    expect(canTransition("REVISED", "ACCEPTED")).toBe(true);
    expect(canTransition("REJECTED", "APPEALED")).toBe(true);
    expect(canTransition("APPEALED", "ACCEPTED")).toBe(true);
  });

  it("refuses everything else", () => {
    expect(canTransition("SUBMITTED", "ACCEPTED")).toBe(false); // must be reviewed first
    expect(canTransition("REJECTED", "WITHDRAWN")).toBe(false);
    expect(canTransition("ACCEPTED", "WITHDRAWN")).toBe(false); // can't withdraw once accepted (D.9)
    expect(canTransition("NOT_SELECTED", "SUBMITTED")).toBe(false);
    expect(isFinal("ACCEPTED") && isFinal("NOT_SELECTED") && isFinal("WITHDRAWN")).toBe(true);
  });
});

describe("submission checklist (Blueprint D.5, C5)", () => {
  it("accepts a complete technical solution", () => {
    expect(evaluateSolution(complete, { helpLevel: "TECHNICAL_SOLUTION", criteriaCount: 2 }).canSubmit).toBe(true);
  });

  it("requires every criterion to be self-checked, AI disclosure and a license", () => {
    const r = evaluateSolution({ ...complete, selfCheck: ["MET", null], aiDisclosure: null, licenseId: null }, { helpLevel: "EXPLANATION", criteriaCount: 2 });
    expect(failing(r)).toEqual(["selfcheck", "ai", "license"]);
  });

  it("requires evidence — or a reason — for technical solutions, but not for explanations", () => {
    const noEvidence = { ...complete, artifacts: [{ isEvidence: false }] };
    expect(failing(evaluateSolution(noEvidence, { helpLevel: "TECHNICAL_SOLUTION", criteriaCount: 2 }))).toEqual(["evidence"]);
    expect(evaluateSolution({ ...noEvidence, noEvidenceReason: "The bug only reproduces on the creator's private cluster." }, { helpLevel: "TECHNICAL_SOLUTION", criteriaCount: 2 }).canSubmit).toBe(true);
    expect(evaluateSolution({ ...noEvidence, artifacts: [] }, { helpLevel: "EXPLANATION", criteriaCount: 2 }).canSubmit).toBe(true);
  });

  it("requires deliverables and run instructions for complete implementations", () => {
    const r = evaluateSolution({ ...complete, artifacts: [{ isEvidence: true }] }, { helpLevel: "COMPLETE_IMPLEMENTATION", criteriaCount: 2 });
    expect(failing(r)).toEqual(["artifacts", "instructions"]);
  });

  it("requires a change note from version 2", () => {
    expect(failing(evaluateSolution({ ...complete, versionNumber: 2 }, { helpLevel: "TECHNICAL_SOLUTION", criteriaCount: 2 }))).toEqual(["change"]);
  });
});

describe("review promise", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  const waiting = (days: number, status = "SUBMITTED") => [{ status, lastSubmittedAt: new Date(now.getTime() - days * 86_400_000) }];
  it("is late only after the promised days, while a decision is still pending", () => {
    expect(reviewOverdue(2, waiting(3), now)).toBe(true);
    expect(reviewOverdue(7, waiting(3), now)).toBe(false);
    expect(reviewOverdue(2, waiting(3, "REJECTED"), now)).toBe(false);
    expect(reviewOverdue(null, waiting(30), now)).toBe(false);
  });
});
