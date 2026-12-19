import { describe, expect, it } from "vitest";
import { artifactChanges, canAppeal, lineDiff, validateReview } from "./rules";

describe("review decisions (Blueprint D.6, C11)", () => {
  it("accept needs a complete scorecard", () => {
    expect(validateReview("ACCEPT", ["MET", null], "", 2)).toHaveProperty("scorecard");
    expect(validateReview("ACCEPT", ["MET", "MET"], "", 2)).toEqual({});
  });

  it("accepting unmet or partial criteria needs a confirmation and a reason", () => {
    const reason = "The latency target no longer matters for this release.";
    for (const weak of ["PARTIAL", "NOT_MET"] as const) {
      expect(Object.keys(validateReview("ACCEPT", ["MET", weak], "", 2)).sort()).toEqual(["acceptUnmet", "feedback"]);
      expect(validateReview("ACCEPT", ["MET", weak], reason, 2)).toHaveProperty("acceptUnmet");
      expect(validateReview("ACCEPT", ["MET", weak], "Fine", 2, true)).toHaveProperty("feedback");
      expect(validateReview("ACCEPT", ["MET", weak], reason, 2, true)).toEqual({});
    }
  });

  it("optional criteria may be left unmet", () => {
    expect(validateReview("ACCEPT", ["MET", "NOT_MET"], "", 2, false, [true, false])).toEqual({});
    expect(validateReview("ACCEPT", ["NOT_MET", "MET"], "", 2, false, [true, false])).toHaveProperty("acceptUnmet");
  });

  it("request changes needs written feedback", () => {
    expect(validateReview("REQUEST_CHANGES", [], "ok", 2)).toHaveProperty("feedback");
    expect(validateReview("REQUEST_CHANGES", [], "Please add the benchmark script.", 2)).toEqual({});
  });

  it("reject needs 30+ characters and at least one criterion not met", () => {
    expect(Object.keys(validateReview("REJECT", ["MET", "MET"], "Too short", 2)).sort()).toEqual(["feedback", "scorecard"]);
    expect(validateReview("REJECT", ["MET", "NOT_MET"], "Runtime is still 3 hours on the full dataset.", 2)).toEqual({});
  });
});

describe("appeals (Blueprint D.10)", () => {
  const rejected = new Date("2026-12-01T00:00:00Z");
  it("allows one appeal within 7 days", () => {
    expect(canAppeal(rejected, false, new Date("2026-12-07T23:00:00Z"))).toBe(true);
    expect(canAppeal(rejected, false, new Date("2026-12-09T00:00:00Z"))).toBe(false);
    expect(canAppeal(rejected, true, new Date("2026-12-02T00:00:00Z"))).toBe(false);
  });
});

describe("what changed (Blueprint D.7)", () => {
  it("diffs lines", () => {
    expect(lineDiff("a\nb\nc", "a\nB\nc\nd")).toEqual([
      { type: "same", text: "a" },
      { type: "del", text: "b" },
      { type: "add", text: "B" },
      { type: "same", text: "c" },
      { type: "add", text: "d" },
    ]);
    expect(lineDiff("same", "same")).toEqual([{ type: "same", text: "same" }]);
  });

  it("finds added and removed artifacts", () => {
    type A = { label: string; source: string; url: string | null; fileId: string | null; snippet: string | null };
    const a: A = { label: "Repo", source: "LINK", url: "https://x", fileId: null, snippet: null };
    const b: A = { label: "Log", source: "FILE", url: null, fileId: "f1", snippet: null };
    const c: A = { label: "Fix", source: "SNIPPET", url: null, fileId: null, snippet: "x=1" };
    const r = artifactChanges([a, b], [a, c]);
    expect(r.added.map((x) => x.label)).toEqual(["Fix"]);
    expect(r.removed.map((x) => x.label)).toEqual(["Log"]);
  });
});
