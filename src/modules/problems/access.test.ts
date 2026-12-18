import { describe, expect, it } from "vitest";
import { canViewProblem } from "./access";

const creator = { id: "c", role: "USER" as const };
const other = { id: "o", role: "USER" as const };
const moderator = { id: "m", role: "MODERATOR" as const };
const see = (status: Parameters<typeof canViewProblem>[0]["status"], visibility: "PUBLIC" | "PRIVATE" = "PUBLIC") =>
  [null, other, creator, moderator].map((viewer) => canViewProblem({ status, visibility, creatorId: "c" }, viewer));

describe("problem visibility (Blueprint E.6)", () => {
  // Order: signed out, another user, creator, moderator.
  it("follows the status", () => {
    expect(see("DRAFT")).toEqual([false, false, true, false]);
    expect(see("PENDING_REVIEW")).toEqual([false, false, true, true]);
    expect(see("REMOVED")).toEqual([false, false, false, true]);
    expect(see("OPEN")).toEqual([true, true, true, true]);
    expect(see("RESOLVED")).toEqual([true, true, true, true]);
  });

  it("hides private problems from everyone but the creator and staff", () => {
    expect(see("OPEN", "PRIVATE")).toEqual([false, false, true, true]);
    expect(see("RESOLVED", "PRIVATE")).toEqual([false, false, true, true]);
  });
});
