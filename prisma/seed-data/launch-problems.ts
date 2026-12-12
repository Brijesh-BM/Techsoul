/**
 * Launch content (Blueprint C4): 60 curated starter problems — 30 Software Engineering and
 * 30 AI/ML — so the platform isn't empty at launch. Each one passes the same quality checklist
 * as a problem posted through the UI (see launch-problems.test.ts).
 *
 * They are realistic composites of common, hard engineering problems: no real company data,
 * no fake links, no credentials. Seed them with `npm run db:seed:problems -- --owner <email>`.
 */
import type { Difficulty, EstimatedEffort, HelpLevel } from "../../src/generated/prisma/enums";
import { aiProblems } from "./launch-problems-ai";
import { softwareProblems } from "./launch-problems-se";

export type StarterProblem = {
  /** Stable key; the problem id becomes `starter-<key>` so seeding is idempotent. */
  key: string;
  /** Problem type slug (v1 §6.1). */
  category: string;
  /** Technology slugs (must exist in the seeded taxonomy). */
  tech: string[];
  title: string;
  summary: string;
  /** Markdown. */
  description: string;
  current: string;
  expected: string;
  attempted: string;
  constraints?: string;
  difficulty: Difficulty;
  effort: EstimatedEffort;
  help: HelpLevel;
  /** Values for the domain template fields (E.5). */
  template: Record<string, string>;
  outcome: string;
  criteria: string[];
};

export const starterProblems: { domain: "software-engineering" | "ai-ml"; problems: StarterProblem[] }[] = [
  { domain: "software-engineering", problems: softwareProblems },
  { domain: "ai-ml", problems: aiProblems },
];
