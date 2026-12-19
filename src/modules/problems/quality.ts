/**
 * The automatic quality checklist shown before publishing (Blueprint C10, D.2 step 5).
 * "required" items block publishing; "suggestion" items are advice.
 * Pure module: used by the preview UI, the publish action and tests.
 */
import type { Difficulty, EstimatedEffort, HelpLevel } from "@/generated/prisma/enums";
import { COMPLETE_IMPLEMENTATION_MIN_TRUST, LIMITS, type WizardStep } from "./constants";
import { findPossibleSecrets, type SecretFinding } from "./secrets";
import { validateTemplateValues, type TemplateField } from "./template-fields";

export type ProblemDraft = {
  /** Posted through the short form. */
  isQuick?: boolean;
  title: string;
  summary: string;
  description: string;
  currentBehavior: string;
  expectedBehavior: string;
  attempted: string;
  constraints: string | null;
  difficulty: Difficulty | null;
  estimatedEffort: EstimatedEffort | null;
  templateData: Record<string, unknown>;
  authorizationStatement: string | null;
  authorizationConfirmedAt: Date | null;
  expectedOutcome: string;
  helpLevel: HelpLevel | null;
  deadlineAt: Date | null;
  criteria: string[];
  /** How many criteria are marked optional. */
  optionalCriteria?: number;
  technologyCount: number;
  resourceCount: number;
};

export type ChecklistItem = {
  id: string;
  level: "required" | "suggestion";
  ok: boolean;
  label: string;
  /** Wizard step where the creator can fix it. */
  step: WizardStep;
};

export type QualityReport = {
  items: ChecklistItem[];
  canPublish: boolean;
  secrets: SecretFinding[];
};

const len = (s: string | null | undefined) => (s ?? "").trim().length;
const within = (s: string, { min, max }: { min: number; max: number }) => len(s) >= min && len(s) <= max;

/** A criterion is "measurable" if it names a number, a comparison or a verifiable check. */
const MEASURABLE = /\d|[<>≤≥=%]|\b(pass(es)?|passing|fails?|returns?|responds?|no (errors?|warnings?)|within|under|below|above|at least|at most|tests?|reproducible|zero)\b/i;

export function evaluateProblem(
  p: ProblemDraft,
  ctx: { templateFields: TemplateField[]; needsAuthorization: boolean; trustLevel: number; now?: Date },
): QualityReport {
  const now = ctx.now ?? new Date();
  const template = validateTemplateValues(ctx.templateFields, p.templateData, { requireAll: true });
  const criteria = p.criteria.map((c) => c.trim()).filter(Boolean);
  // The short form's lighter checklist applies only while it asks for an explanation.
  const quick = Boolean(p.isQuick) && p.helpLevel === "EXPLANATION";
  const skippedWhenQuick = ["summary", "behavior", "template"];

  const items: ChecklistItem[] = [
    { id: "title", level: "required", step: 2, ok: within(p.title, LIMITS.title), label: `Title is ${LIMITS.title.min}–${LIMITS.title.max} characters` },
    { id: "summary", level: "required", step: 2, ok: within(p.summary, LIMITS.summary), label: `Short summary is ${LIMITS.summary.min}–${LIMITS.summary.max} characters` },
    { id: "description", level: "required", step: 2, ok: len(p.description) >= LIMITS.description.min, label: `Problem description has at least ${LIMITS.description.min} characters` },
    { id: "behavior", level: "required", step: 2, ok: len(p.currentBehavior) >= LIMITS.behavior.min && len(p.expectedBehavior) >= LIMITS.behavior.min, label: "Current and expected behavior are both described" },
    { id: "attempted", level: "required", step: 2, ok: len(p.attempted) >= LIMITS.attempted.min, label: "You explained what you have already tried (including AI tools)" },
    { id: "effort", level: "required", step: 2, ok: p.estimatedEffort !== null, label: "Estimated effort is set" },
    { id: "template", level: "required", step: 3, ok: Object.keys(template.errors).length === 0, label: "Required domain details are filled in" },
  ];

  if (ctx.needsAuthorization) {
    items.push({
      id: "authorization",
      level: "required",
      step: 3,
      ok: len(p.authorizationStatement) >= LIMITS.authorization.min && p.authorizationConfirmedAt !== null,
      label: "Authorization and scope statement is written and confirmed",
    });
  }

  items.push(
    { id: "outcome", level: "required", step: 4, ok: len(p.expectedOutcome) >= LIMITS.expectedOutcome.min, label: "Expected outcome is described" },
    { id: "criteria", level: "required", step: 4, ok: criteria.length >= LIMITS.criteria.min && criteria.length <= LIMITS.criteria.max, label: `${LIMITS.criteria.min}–${LIMITS.criteria.max} acceptance criteria` },
    { id: "help", level: "required", step: 4, ok: p.helpLevel !== null, label: "Type of help required is chosen" },
  );
  if (criteria.length && p.optionalCriteria) {
    items.push({ id: "required-criterion", level: "required", step: 4, ok: p.optionalCriteria < criteria.length, label: "At least one acceptance criterion is required, not optional" });
  }

  if (p.helpLevel === "COMPLETE_IMPLEMENTATION") {
    items.push({
      id: "help-trust",
      level: "required",
      step: 4,
      ok: ctx.trustLevel >= COMPLETE_IMPLEMENTATION_MIN_TRUST,
      label: "Complete implementation requests unlock after your first approved problem and 7 days on Techsoul",
    });
  }
  if (p.deadlineAt) {
    items.push({ id: "deadline", level: "required", step: 4, ok: p.deadlineAt > now, label: "Deadline is in the future" });
  }

  items.push(
    { id: "technologies", level: "suggestion", step: 1, ok: p.technologyCount > 0, label: "Add at least one technology tag" },
    { id: "difficulty", level: "suggestion", step: 2, ok: p.difficulty !== null, label: "Estimate the difficulty" },
    { id: "measurable", level: "suggestion", step: 4, ok: criteria.length === 0 || criteria.some((c) => MEASURABLE.test(c)), label: "Make acceptance criteria measurable (a number, a test or a clear check)" },
    { id: "resources", level: "suggestion", step: 4, ok: p.resourceCount > 0, label: "Add at least one log, screenshot, file or link" },
  );

  const secrets = findPossibleSecrets({
    Description: p.description,
    "Current behavior": p.currentBehavior,
    "Expected behavior": p.expectedBehavior,
    "Already tried": p.attempted,
    Constraints: p.constraints,
    "Expected outcome": p.expectedOutcome,
    "Domain details": Object.values(p.templateData).flat().join("\n"),
  });

  const applicable = quick ? items.filter((i) => !skippedWhenQuick.includes(i.id)) : items;
  return { items: applicable, secrets, canPublish: applicable.every((i) => i.level !== "required" || i.ok) };
}
