import { describe, expect, it } from "vitest";
import { templates } from "../../../prisma/seed-data/templates";
import { domains } from "../../../prisma/seed-data/taxonomy";
import { templateFieldsSchema, validateTemplateValues, type TemplateField } from "./template-fields";

const fields: TemplateField[] = [
  { key: "board", label: "Board", type: "text", required: true },
  { key: "provider", label: "Provider", type: "select", required: false, options: ["AWS", "Azure"] },
  { key: "platforms", label: "Platforms", type: "multiselect", required: false, options: ["iOS", "Android"] },
  { key: "fps", label: "FPS", type: "number", required: false },
  { key: "repo", label: "Repo", type: "url", required: false },
];

describe("seeded templates (Blueprint E.5)", () => {
  it("has one valid template per domain", () => {
    expect(templates.map((t) => t.domainSlug).sort()).toEqual(domains.map((d) => d.slug).sort());
    for (const t of templates) expect(templateFieldsSchema.safeParse(t.fields).success, t.key).toBe(true);
  });
});

describe("validateTemplateValues", () => {
  it("keeps valid values, drops unknown keys and empty values", () => {
    const r = validateTemplateValues(
      fields,
      { board: " ESP32 ", provider: "AWS", platforms: ["iOS", "iOS"], fps: "15", repo: "", hacker: "x" },
      { requireAll: true },
    );
    expect(r.errors).toEqual({});
    expect(r.values).toEqual({ board: "ESP32", provider: "AWS", platforms: ["iOS"], fps: "15" });
  });

  it("enforces required fields only when requireAll is set (drafts may be incomplete)", () => {
    expect(validateTemplateValues(fields, {}, { requireAll: true }).errors).toHaveProperty("board");
    expect(validateTemplateValues(fields, {}, { requireAll: false }).errors).toEqual({});
  });

  it("rejects values outside options, non-numbers and non-http links", () => {
    const r = validateTemplateValues(
      fields,
      { board: "x", provider: "GCP", platforms: ["Windows"], fps: "fast", repo: "javascript:alert(1)" },
      { requireAll: false },
    );
    expect(Object.keys(r.errors).sort()).toEqual(["fps", "platforms", "provider", "repo"]);
  });
});
