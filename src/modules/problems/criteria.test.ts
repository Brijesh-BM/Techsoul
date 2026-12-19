import { describe, expect, it } from "vitest";
import { planCriteria, zipCriteria } from "./criteria";

describe("acceptance criteria editing", () => {
  it("pairs form fields and drops empty rows", () => {
    expect(zipCriteria(["A", "  ", "C"], ["1", "2", ""], ["1", "1", "0"])).toEqual([
      { id: "1", text: "A", required: true },
      { id: "", text: "C", required: false },
    ]);
  });

  it("keeps ids through rewording and reordering", () => {
    const plan = planCriteria(["a", "b"], [
      { id: "b", text: "B reworded", required: true },
      { id: "", text: "New", required: false },
    ]);
    expect(plan.update).toEqual([{ id: "b", text: "B reworded", required: true, order: 0 }]);
    expect(plan.create).toEqual([{ text: "New", required: false, order: 1 }]);
    expect(plan.remove).toEqual(["a"]);
  });

  it("never trusts an id from another problem or a repeated one", () => {
    const plan = planCriteria(["a"], [
      { id: "a", text: "x", required: true },
      { id: "a", text: "y", required: true },
      { id: "foreign", text: "z", required: true },
    ]);
    expect(plan.update.map((c) => c.text)).toEqual(["x"]);
    expect(plan.create.map((c) => c.text)).toEqual(["y", "z"]);
    expect(plan.remove).toEqual([]);
  });
});
