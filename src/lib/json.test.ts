import { describe, expect, it } from "vitest";
import { canonicalJson } from "./json";

describe("canonicalJson", () => {
  it("treats objects with reordered keys (as PostgreSQL jsonb returns them) as equal", () => {
    expect(canonicalJson({ model: "YOLOv8n", dataset: "4k", nested: { b: 1, a: [2, { d: 1, c: 0 }] } })).toBe(
      canonicalJson({ nested: { a: [2, { c: 0, d: 1 }], b: 1 }, dataset: "4k", model: "YOLOv8n" }),
    );
  });

  it("keeps array order significant", () => {
    expect(canonicalJson(["a", "b"])).not.toBe(canonicalJson(["b", "a"]));
  });
});
