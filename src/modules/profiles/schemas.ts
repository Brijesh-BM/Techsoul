import { z } from "zod";
import { displayNameSchema } from "@/modules/auth/schemas";

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters.`)
    .transform((v) => (v.length === 0 ? null : v));

/** http(s) URL only (no javascript:, data: …). Optionally restricted to given hosts. */
const optionalUrl = (label: string, hosts?: string[]) =>
  z
    .string()
    .trim()
    .max(300, `${label} is too long.`)
    .transform((v) => (v.length === 0 ? null : v))
    .refine((v) => {
      if (v === null) return true;
      try {
        const url = new URL(v);
        if (url.protocol !== "https:" && url.protocol !== "http:") return false;
        if (!hosts) return true;
        const host = url.hostname.toLowerCase();
        return hosts.some((h) => host === h || host.endsWith(`.${h}`));
      } catch {
        return false;
      }
    }, hosts ? `Enter a ${label} link (${hosts[0]}).` : `Enter a valid link starting with https://`);

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const profileSchema = z.object({
  displayName: displayNameSchema,
  headline: optionalText(120, "Headline"),
  bio: optionalText(2000, "Experience"),
  location: optionalText(80, "Location"),
  websiteUrl: optionalUrl("website"),
  githubUrl: optionalUrl("GitHub", ["github.com"]),
  linkedinUrl: optionalUrl("LinkedIn", ["linkedin.com"]),
  showLocation: checkbox,
  showLinks: checkbox,
});

export const MAX_EXPERTISE_DOMAINS = 5;
export const MAX_INTEREST_DOMAINS = 8;
export const MAX_TECHNOLOGIES = 40;
export const MAX_SKILLS = 20;

const idList = (max: number, label: string) =>
  z.array(z.string().min(1).max(40)).max(max, `Choose at most ${max} ${label}.`).transform((ids) => [...new Set(ids)]);

export const technicalProfileSchema = z.object({
  expertiseDomainIds: idList(MAX_EXPERTISE_DOMAINS, "domains"),
  interestDomainIds: idList(MAX_INTEREST_DOMAINS, "interests"),
  technologyIds: idList(MAX_TECHNOLOGIES, "technologies"),
  /** Comma- or newline-separated free-text skills. */
  skills: z
    .string()
    .max(2000)
    .transform((raw) => {
      // Keep the first spelling of each skill (case-insensitive duplicates dropped).
      const seen = new Map<string, string>();
      for (const part of raw.split(/[,\n]/)) {
        const skill = part.trim().replace(/\s+/g, " ");
        if (skill && !seen.has(skill.toLowerCase())) seen.set(skill.toLowerCase(), skill);
      }
      return [...seen.values()];
    })
    .pipe(
      z
        .array(z.string().max(40, "Each skill must be at most 40 characters."))
        .max(MAX_SKILLS, `List at most ${MAX_SKILLS} skills.`),
    ),
});

export type TechnicalProfileInput = z.infer<typeof technicalProfileSchema>;
