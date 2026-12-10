import { describe, expect, it } from "vitest";
import { profileSchema, technicalProfileSchema } from "./schemas";

const base = {
  displayName: "Asha Rao",
  headline: "",
  bio: "",
  location: "",
  websiteUrl: "",
  githubUrl: "",
  linkedinUrl: "",
  showLocation: "on",
  showLinks: null,
};

describe("profile schema", () => {
  it("turns empty optional fields into null and parses checkboxes", () => {
    const r = profileSchema.parse(base);
    expect(r.headline).toBeNull();
    expect(r.showLocation).toBe(true);
    expect(r.showLinks).toBe(false);
  });

  it("only accepts http(s) links (no javascript: URLs)", () => {
    expect(profileSchema.safeParse({ ...base, websiteUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...base, websiteUrl: "https://asha.dev" }).success).toBe(true);
  });

  it("checks GitHub and LinkedIn hosts", () => {
    expect(profileSchema.safeParse({ ...base, githubUrl: "https://gitlab.com/asha" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...base, githubUrl: "https://github.com/asha" }).success).toBe(true);
    expect(profileSchema.safeParse({ ...base, linkedinUrl: "https://evil-linkedin.com/x" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...base, linkedinUrl: "https://www.linkedin.com/in/asha" }).success).toBe(true);
  });
});

describe("technical profile schema", () => {
  it("splits, trims and de-duplicates skills case-insensitively", () => {
    const r = technicalProfileSchema.parse({
      expertiseDomainIds: ["a", "a"],
      interestDomainIds: [],
      technologyIds: [],
      skills: "Computer vision,  debugging\nComputer Vision, , API design",
    });
    expect(r.skills).toEqual(["Computer vision", "debugging", "API design"]);
    expect(r.expertiseDomainIds).toEqual(["a"]);
  });

  it("enforces limits", () => {
    const tooMany = technicalProfileSchema.safeParse({
      expertiseDomainIds: ["1", "2", "3", "4", "5", "6"],
      interestDomainIds: [],
      technologyIds: [],
      skills: "",
    });
    expect(tooMany.success).toBe(false);
  });
});
