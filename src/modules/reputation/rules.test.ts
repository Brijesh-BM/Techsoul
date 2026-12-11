import { describe, expect, it } from "vitest";
import { badgesFor, median, nextTier, reliability, tierFor } from "./rules";

describe("tiers (Blueprint E.7)", () => {
  it("needs the points and the accepted-solution requirement", () => {
    expect(tierFor(0, 0, 0)).toBe("Newcomer");
    expect(tierFor(60, 0, 0)).toBe("Contributor");
    expect(tierFor(250, 0, 0)).toBe("Contributor"); // Solver needs ≥ 1 accepted
    expect(tierFor(250, 1, 1)).toBe("Solver");
    expect(tierFor(1200, 5, 1)).toBe("Expert");
    expect(tierFor(3500, 15, 1)).toBe("Expert"); // Master needs ≥ 2 domains
    expect(tierFor(3500, 15, 2)).toBe("Master");
  });

  it("explains what the next tier needs", () => {
    expect(nextTier(150, 0, 0)).toEqual({ name: "Solver", pointsNeeded: 50, acceptedNeeded: 1, domainsNeeded: 0 });
    expect(nextTier(5000, 20, 3)).toBeNull();
  });
});

describe("reliability", () => {
  it("is hidden below 3 attempts and uses the last 15", () => {
    expect(reliability([true, true])).toBeNull();
    expect(reliability([true, false, true, true])).toBe(75);
    expect(reliability([...Array(15).fill(true), ...Array(10).fill(false)])).toBe(100);
  });
});

describe("badges", () => {
  const none = { accepted: 0, maxAcceptedInOneDomain: 0, reliability: null, attempts: 0, medianReviewDays: null, reviewsGiven: 0, pinnedClarifications: 0 };
  it("awards earned badges only", () => {
    expect(badgesFor(none)).toEqual([]);
    const ids = badgesFor({ accepted: 3, maxAcceptedInOneDomain: 3, reliability: 100, attempts: 5, medianReviewDays: 1.5, reviewsGiven: 3, pinnedClarifications: 5 }).map((b) => b.id);
    expect(ids).toEqual(["first-solve", "domain-specialist", "reliable", "fast-reviewer", "clear-communicator"]);
    expect(badgesFor({ ...none, reliability: 100, attempts: 4 })).toEqual([]);
  });

  it("median", () => {
    expect(median([])).toBeNull();
    expect(median([5, 1, 3])).toBe(3);
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });
});
