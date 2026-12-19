import { describe, expect, it } from "vitest";
import { buildSkills } from "./rules";

describe("demonstrated skills", () => {
  it("counts per area and keeps the highest level", () => {
    expect(
      buildSkills([
        { type: "accepted", areas: ["Python", "Python"], level: 2 },
        { type: "accepted", areas: ["Python"], level: 4 },
        { type: "contribution", areas: ["Python", "Redis"] },
      ]),
    ).toEqual([
      { name: "Python", accepted: 2, contributions: 1, level: 4 },
      { name: "Redis", accepted: 0, contributions: 1, level: null },
    ]);
  });
});
