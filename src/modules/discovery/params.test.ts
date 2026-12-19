import { describe, expect, it } from "vitest";
import { activeFilterCount, exploreHref, parseExploreParams } from "./params";
import { describeTrackRecord } from "./track-record";

describe("parseExploreParams", () => {
  it("uses defaults for an empty URL", () => {
    expect(parseExploreParams({})).toEqual({
      q: "", domain: null, type: null, tech: null, difficulty: null, effort: null, help: null,
      status: "open", posted: null, materials: false, promise: false, mine: false, sort: "newest", page: 1,
    });
  });

  it("defaults to best match when searching, and ignores best match without a search", () => {
    expect(parseExploreParams({ q: "esp32" }).sort).toBe("relevance");
    expect(parseExploreParams({ sort: "relevance" }).sort).toBe("newest");
    expect(parseExploreParams({ q: "x", sort: "needs" }).sort).toBe("needs");
  });

  it("drops invalid values instead of failing", () => {
    const q = parseExploreParams({
      domain: "AI ML'; drop table", tech: "python", difficulty: "LEGENDARY", status: "deleted", sort: "random", page: "-3", posted: "2y",
    });
    expect(q).toMatchObject({ domain: null, tech: "python", difficulty: null, status: "open", sort: "newest", page: 1, posted: null });
  });

  it("normalizes whitespace and bounds the search text", () => {
    expect(parseExploreParams({ q: "  esp32   reset \n" }).q).toBe("esp32 reset");
    expect(parseExploreParams({ q: "a".repeat(500) }).q).toHaveLength(120);
  });
});

describe("exploreHref", () => {
  it("omits defaults and resets the page when filters change", () => {
    const base = parseExploreParams({ q: "yolo", domain: "ai-ml", page: "3" });
    expect(exploreHref(base, { page: 3 })).toBe("/explore?q=yolo&domain=ai-ml&page=3");
    expect(exploreHref(base, { domain: null })).toBe("/explore?q=yolo");
    expect(exploreHref(parseExploreParams({}))).toBe("/explore");
    expect(exploreHref(parseExploreParams({}), { sort: "needs", status: "all" })).toBe("/explore?status=all&sort=needs");
  });

  it("round-trips through the parser", () => {
    const q = parseExploreParams({ q: "api latency", type: "optimization", effort: "HALF_DAY", help: "EXPLANATION", posted: "30d", sort: "active", page: "2" });
    const params = Object.fromEntries(new URL(exploreHref(q, { page: 2 }), "http://x").searchParams);
    expect(parseExploreParams(params)).toEqual(q);
  });

  it("carries the one-click filters", () => {
    const q = parseExploreParams({ materials: "1", promise: "yes", mine: "1" });
    expect([q.materials, q.promise, q.mine]).toEqual([true, false, true]);
    expect(exploreHref(q)).toBe("/explore?materials=1&mine=1");
    expect(activeFilterCount(q)).toBe(2);
  });

  it("counts active filters", () => {
    expect(activeFilterCount(parseExploreParams({ domain: "ai-ml", status: "all", q: "x" }))).toBe(2);
  });
});

describe("creator track record (Blueprint C2)", () => {
  it("labels new creators honestly", () => {
    expect(describeTrackRecord({ published: 1, resolved: 0, closedUnsolved: 0 }).label).toBe("New creator");
    expect(describeTrackRecord({ published: 4, resolved: 0, closedUnsolved: 0 }).label).toBe("4 problems posted");
  });

  it("shows the acceptance rate once problems are finished", () => {
    expect(describeTrackRecord({ published: 5, resolved: 4, closedUnsolved: 1 })).toMatchObject({ label: "Accepts 80%", tone: "good" });
    expect(describeTrackRecord({ published: 5, resolved: 0, closedUnsolved: 4 })).toMatchObject({ label: "Accepts 0%", tone: "warn" });
  });

  it("adds review speed and flags creators who leave solutions waiting (D.9)", () => {
    expect(describeTrackRecord({ published: 3, resolved: 2, closedUnsolved: 0, medianReviewDays: 2.2 }).label).toBe("Accepts 100% · replies in ~2 days");
    const slow = describeTrackRecord({ published: 3, resolved: 2, closedUnsolved: 0, awaiting: 1 });
    expect(slow.tone).toBe("warn");
    expect(slow.detail).toContain("1 problem has solutions waiting 14+ days");
  });
});
