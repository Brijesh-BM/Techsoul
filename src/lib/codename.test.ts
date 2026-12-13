import { describe, expect, it } from "vitest";
import { codename, hash32 } from "./codename";

describe("problem codenames", () => {
  it("is stable for an id and readable", () => {
    expect(codename("starter-se-01")).toBe(codename("starter-se-01"));
    expect(codename("abc")).toMatch(/^[A-Z]+-[0-9A-Z]{3}$/);
  });

  it("rarely collides across many ids", () => {
    const ids = Array.from({ length: 2000 }, (_, i) => `cm${i.toString(36)}x${(i * 7919).toString(36)}`);
    const names = new Set(ids.map(codename));
    expect(names.size / ids.length).toBeGreaterThan(0.99);
  });

  it("hash32 is deterministic", () => {
    expect(hash32("techsoul")).toBe(hash32("techsoul"));
    expect(hash32("a")).not.toBe(hash32("b"));
  });
});
