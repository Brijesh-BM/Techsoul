import { describe, expect, it, vi } from "vitest";

// request.ts imports next/headers for other helpers; safeRedirectPath is pure.
vi.mock("next/headers", () => ({ headers: vi.fn() }));
const { safeRedirectPath } = await import("./request");

describe("safeRedirectPath (open-redirect protection)", () => {
  it.each([
    ["/home", "/home"],
    ["/u/asha?tab=activity", "/u/asha?tab=activity"],
  ])("allows same-site path %j", (input, expected) => {
    expect(safeRedirectPath(input)).toBe(expected);
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", "home", "/a\r\nSet-Cookie:x", 42, null])(
    "falls back for %j",
    (input) => {
      expect(safeRedirectPath(input)).toBe("/home");
    },
  );
});
