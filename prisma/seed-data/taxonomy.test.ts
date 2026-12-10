import { describe, expect, it } from "vitest";
import { categories, domains, slugify, technologies } from "./taxonomy";

describe("seed taxonomy", () => {
  it("contains the 12 problem types from v1 §6.1, in order", () => {
    expect(categories.map((c) => c.name)).toEqual([
      "Bug / Error",
      "Development / Feature Request",
      "Optimization",
      "Architecture / System Design",
      "AI / Machine Learning",
      "Data Engineering / Database",
      "DevOps / Infrastructure",
      "Cybersecurity",
      "Networking",
      "IoT / Hardware",
      "UI/UX",
      "Technical Research",
    ]);
  });

  it("features exactly Software Engineering and AI/ML at launch (Blueprint C4)", () => {
    const featured = domains.filter((d) => d.launchStatus === "FEATURED").map((d) => d.slug);
    expect(featured).toEqual(["software-engineering", "ai-ml"]);
  });

  it("only references domains and suggested domains that exist", () => {
    const domainSlugs = new Set(domains.map((d) => d.slug));
    for (const category of categories) {
      if (category.suggestedDomainSlug) expect(domainSlugs).toContain(category.suggestedDomainSlug);
    }
    for (const [name, , slugs] of technologies) {
      for (const slug of slugs) expect(domainSlugs, `${name} → ${slug}`).toContain(slug);
    }
  });

  it("has unique slugs everywhere", () => {
    const unique = (values: string[]) => new Set(values).size === values.length;
    expect(unique(domains.map((d) => d.slug))).toBe(true);
    expect(unique(categories.map((c) => c.slug))).toBe(true);
    expect(unique(technologies.map(([name]) => slugify(name)))).toBe(true);
  });

  it("slugifies symbols in technology names without collisions", () => {
    expect(slugify("C++")).toBe("cplusplus");
    expect(slugify("C#")).toBe("csharp");
    expect(slugify(".NET")).toBe("net");
    expect(slugify("TCP/IP")).toBe("tcp-ip");
  });
});
