import { describe, expect, it } from "vitest";
import { commentsPerDay, describeActivity, excerpt, extractMentions, isInactive, splitMentions, statusAfterParticipation } from "./rules";

const DAY = 86_400_000;

describe("participation status (Blueprint E.1)", () => {
  it("moves OPEN → IN_PROGRESS on the first attempt and back when nobody works any more", () => {
    expect(statusAfterParticipation("OPEN", 1)).toBe("IN_PROGRESS");
    expect(statusAfterParticipation("IN_PROGRESS", 0)).toBe("OPEN");
    expect(statusAfterParticipation("IN_PROGRESS", 2)).toBe("IN_PROGRESS");
  });

  it("never changes review or final statuses", () => {
    for (const s of ["UNDER_REVIEW", "STALE", "RESOLVED", "CLOSED"] as const) {
      expect(statusAfterParticipation(s, 0)).toBe(s);
      expect(statusAfterParticipation(s, 3)).toBe(s);
    }
  });
});

describe("inactivity (Blueprint D.4)", () => {
  const now = new Date("2026-12-31T00:00:00Z");
  it("marks attempts inactive after 21 days without activity", () => {
    expect(isInactive(new Date(now.getTime() - 20 * DAY), now)).toBe(false);
    expect(isInactive(new Date(now.getTime() - 21 * DAY), now)).toBe(true);
  });
});

describe("comment limits (Blueprint E.8)", () => {
  it("allows 20 per day at trust level 1 and more later", () => {
    expect(commentsPerDay(1)).toBe(20);
    expect(commentsPerDay(2)).toBeGreaterThan(20);
  });
});

describe("mentions", () => {
  it("finds @usernames but not emails, paths or too-short names", () => {
    expect(extractMentions("Thanks @Asha_Rao and @dev-42! Mail me at a@b.com, see /x/@foo, @ab")).toEqual(["asha_rao", "dev-42"]);
    expect(extractMentions("@asha twice @ASHA")).toEqual(["asha"]);
  });

  it("only links known users", () => {
    expect(splitMentions("hi @asha and @ghost.", new Set(["asha"]))).toEqual([
      { text: "hi " },
      { username: "asha" },
      { text: " and @ghost." },
    ]);
    expect(splitMentions("no mentions", new Set())).toEqual([{ text: "no mentions" }]);
  });
});

describe("activity text (v1 §8.7)", () => {
  it("describes events", () => {
    expect(describeActivity("PARTICIPANT_STARTED", null)).toBe("started working on it");
    expect(describeActivity("PROBLEM_UPDATED", { revision: 3, summary: "Raised the target" })).toBe(
      "updated the requirements (revision 3): “Raised the target”",
    );
    expect(describeActivity("CLARIFICATION_PINNED", { revision: 2 })).toBe("pinned a clarification (revision 2)");
  });

  it("makes short excerpts from Markdown", () => {
    expect(excerpt("## Which **board**?\nMore text")).toBe("Which board?");
    expect(excerpt("x".repeat(200), 10)).toBe("xxxxxxxxx…");
    expect(excerpt("With `plan_cache_mode = auto` and *emphasis* and [docs](https://x.io)")).toBe(
      "With plan_cache_mode = auto and emphasis and docs",
    );
    expect(excerpt("> quoted __bold__ snake_case_name")).toBe("quoted bold snake_case_name");
  });
});
