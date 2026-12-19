/**
 * Labels and limits for problems (v1 §6, Blueprint D.2). Pure module, safe for client components.
 */
import type {
  Difficulty,
  EstimatedEffort,
  HelpLevel,
  ProblemStatus,
  ResourceKind,
} from "@/generated/prisma/enums";

export const LIMITS = {
  title: { min: 15, max: 150 },
  summary: { min: 30, max: 280 },
  description: { min: 100, max: 20_000 },
  behavior: { min: 10, max: 4_000 },
  attempted: { min: 20, max: 4_000 },
  constraints: { max: 2_000 },
  expectedOutcome: { min: 20, max: 4_000 },
  criterion: { min: 5, max: 300 },
  criteria: { min: 1, max: 10 },
  authorization: { min: 50, max: 2_000 },
  technologies: { max: 15 },
  changeSummary: { min: 10, max: 300 },
  resourceLabel: { max: 120 },
  resources: { max: 20 },
} as const;

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  EXPERT: "Expert",
};

export const EFFORT_LABELS: Record<EstimatedEffort, string> = {
  UNDER_2_HOURS: "Under 2 hours",
  HALF_DAY: "Half a day",
  ONE_TO_THREE_DAYS: "1–3 days",
  WEEK_PLUS: "1 week or more",
};

export const HELP_LEVELS: Record<HelpLevel, { label: string; description: string }> = {
  EXPLANATION: {
    label: "Explanation",
    description: "Understand the problem and receive a technical explanation.",
  },
  TECHNICAL_SOLUTION: {
    label: "Technical solution",
    description: "Receive corrected code, configuration, a design or another technical deliverable.",
  },
  COMPLETE_IMPLEMENTATION: {
    label: "Complete implementation",
    description: "A solver investigates and produces a more complete implementation.",
  },
};

/** Blueprint C2/E.8: requesting a complete implementation needs trust level 2. */
export const COMPLETE_IMPLEMENTATION_MIN_TRUST = 2;

export const RESOURCE_KIND_LABELS: Record<ResourceKind, string> = {
  SCREENSHOT: "Screenshot or image",
  VIDEO: "Video",
  LOG: "Log",
  DOCUMENT: "Document or PDF",
  CODE: "Code",
  REPOSITORY: "Repository",
  DATASET: "Dataset",
  MODEL: "Model file",
  CONFIG: "Configuration",
  DIAGRAM: "Diagram",
  DOCUMENTATION: "External documentation",
  OTHER: "Other",
};

/** Statuses visible to everyone (E.6). DRAFT and PENDING_REVIEW are owner/moderator only. */
/** How soon a creator can promise a first review. */
export const REVIEW_COMMITMENT_DAYS = [2, 7, 14] as const;

export const PUBLIC_STATUSES: ProblemStatus[] = ["OPEN", "IN_PROGRESS", "UNDER_REVIEW", "RESOLVED", "CLOSED", "STALE"];

/** E.1 "active" statuses — the creator can still edit requirements (with a revision). */
export const ACTIVE_STATUSES: ProblemStatus[] = ["OPEN", "IN_PROGRESS", "UNDER_REVIEW", "STALE"];

/** Wizard steps (Blueprint D.2). */
export const WIZARD_STEPS = [
  { n: 1, title: "Problem type" },
  { n: 2, title: "Describe" },
  { n: 3, title: "Domain details" },
  { n: 4, title: "Outcome & resources" },
  { n: 5, title: "Preview & publish" },
] as const;

export type WizardStep = (typeof WIZARD_STEPS)[number]["n"];

/**
 * Cybersecurity problems need an authorization and scope statement (Blueprint D.2 step 3).
 * Applies to the Cybersecurity problem type and to every problem in the security domain.
 */
export function requiresAuthorization(categorySlug: string, domainSlug: string): boolean {
  return categorySlug === "cybersecurity" || domainSlug === "security-networking";
}

/**
 * Starting text for a moderator's "Needs clarification" note (Blueprint C10: kind and
 * constructive). The moderator must replace the bracketed part with specific suggestions.
 */
export const MODERATION_PLACEHOLDER = "[what to clarify or add]";

export const MODERATION_RETURN_TEMPLATE = `Thanks for posting your problem! Before it goes public, a few changes will help solvers understand it:

- ${MODERATION_PLACEHOLDER}

Once updated, publish it again and we'll take another look.`;
