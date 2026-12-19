import { describe, expect, it } from "vitest";
import { allowedKinds, verificationErrors, verificationLevel } from "./rules";

const nothing = { hasEvidence: false, creatorReviewed: false, records: [] };

describe("verification ladder", () => {
  it("climbs only on what was actually done", () => {
    expect(verificationLevel(nothing)).toBe(0);
    expect(verificationLevel({ ...nothing, hasEvidence: true })).toBe(1);
    expect(verificationLevel({ ...nothing, creatorReviewed: true })).toBe(2);
    expect(verificationLevel({ ...nothing, records: [{ kind: "REPRODUCTION", passed: true }] })).toBe(3);
    expect(verificationLevel({ ...nothing, records: [{ kind: "CONTROLLED_TEST", passed: true }] })).toBe(4);
  });

  it("ignores failed and removed checks", () => {
    const records = [
      { kind: "CONTROLLED_TEST" as const, passed: false },
      { kind: "REPRODUCTION" as const, passed: true, removedAt: new Date() },
    ];
    expect(verificationLevel({ ...nothing, records })).toBe(0);
  });

  it("never lets solvers vouch for themselves", () => {
    expect(allowedKinds({ isSolver: true, isCreator: true, isStaff: true })).toEqual([]);
    expect(allowedKinds({ isSolver: false, isCreator: false, isStaff: false })).toEqual(["REPRODUCTION"]);
    expect(allowedKinds({ isSolver: false, isCreator: true, isStaff: false })).toContain("CONTROLLED_TEST");
  });

  it("needs a commit for a controlled test", () => {
    const input = { outcome: "passed", method: "Ran the export with 50k rows and it finished.", environment: "", commitSha: "" };
    expect(verificationErrors({ ...input, kind: "REPRODUCTION" })).toEqual({});
    expect(verificationErrors({ ...input, kind: "CONTROLLED_TEST" })).toHaveProperty("commitSha");
    expect(verificationErrors({ ...input, kind: "REPRODUCTION", commitSha: "abc" })).toHaveProperty("commitSha");
  });
});
