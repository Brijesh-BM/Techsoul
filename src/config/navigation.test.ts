import { describe, expect, it } from "vitest";
import { isNavItemActive, mainNav } from "./navigation";

describe("main navigation", () => {
  it("follows the order defined in v1 §5.1", () => {
    expect(mainNav.map((item) => item.label)).toEqual([
      "Home",
      "Explore Problems",
      "My Problems",
      "My Solutions",
      "Bookmarks",
      "Community",
      "Notifications",
      "Profile",
    ]);
  });

  it("marks exact and nested paths active, but not lookalike prefixes", () => {
    expect(isNavItemActive("/explore", "/explore")).toBe(true);
    expect(isNavItemActive("/explore/ai-ml", "/explore")).toBe(true);
    expect(isNavItemActive("/explorers", "/explore")).toBe(false);
    expect(isNavItemActive("/home", "/explore")).toBe(false);
  });
});
