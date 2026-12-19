/**
 * Input schemas for Post a Problem (Blueprint D.2). Drafts are saved leniently — only formats
 * and maximum lengths are enforced — because a draft may be incomplete. Completeness is
 * enforced at publish time by the quality checklist (quality.ts).
 */
import { z } from "zod";
import { Difficulty, EstimatedEffort, HelpLevel, ResourceKind } from "@/generated/prisma/enums";
import { LIMITS, REVIEW_COMMITMENT_DAYS } from "./constants";
import { isHttpUrl } from "./template-fields";

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max.toLocaleString()} characters.`);
const optionalEnum = <T extends Record<string, string>>(values: T) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.enum(values).nullable());

export const stepTypeSchema = z.object({
  categoryId: z.string().min(1, "Choose a problem type."),
  domainId: z.string().min(1, "Choose the primary domain."),
  technologyIds: z
    .array(z.string().min(1))
    .max(LIMITS.technologies.max, `Choose at most ${LIMITS.technologies.max} technologies.`)
    .transform((ids) => [...new Set(ids)]),
});

export const stepDescribeSchema = z.object({
  title: text(LIMITS.title.max),
  summary: text(LIMITS.summary.max),
  description: text(LIMITS.description.max),
  currentBehavior: text(LIMITS.behavior.max),
  expectedBehavior: text(LIMITS.behavior.max),
  attempted: text(LIMITS.attempted.max),
  constraints: text(LIMITS.constraints.max).transform((v) => v || null),
  difficulty: optionalEnum(Difficulty),
  estimatedEffort: optionalEnum(EstimatedEffort),
});

export const stepDetailsSchema = z.object({
  authorizationStatement: text(LIMITS.authorization.max).transform((v) => v || null),
  authorizationConfirmed: z.boolean(),
});

/** Deadline arrives as YYYY-MM-DD; stored as the end of that day (UTC). At most a year ahead. */
const deadlineSchema = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date." });
      return z.NEVER;
    }
    const date = new Date(`${v}T23:59:59.000Z`);
    const max = new Date(Date.now() + 366 * 24 * 3600 * 1000);
    if (Number.isNaN(date.getTime()) || date > max) {
      ctx.addIssue({ code: "custom", message: "Choose a date within the next 12 months." });
      return z.NEVER;
    }
    return date;
  });

export const stepOutcomeSchema = z.object({
  expectedOutcome: text(LIMITS.expectedOutcome.max),
  criteria: z
    .array(z.object({ id: z.string().max(40), text: text(LIMITS.criterion.max), required: z.boolean() }))
    .max(LIMITS.criteria.max, `Use at most ${LIMITS.criteria.max} acceptance criteria.`),
  reviewWithinDays: z
    .string()
    .optional()
    .transform((v) => REVIEW_COMMITMENT_DAYS.find((d) => String(d) === v) ?? null),
  helpLevel: optionalEnum(HelpLevel),
  deadline: deadlineSchema,
});

export const linkResourceSchema = z.object({
  kind: z.enum(ResourceKind),
  label: z.string().trim().min(2, "Add a short label.").max(LIMITS.resourceLabel.max),
  url: z
    .string()
    .trim()
    .max(1000)
    .refine(isHttpUrl, "Enter a full link starting with https://"),
});

export const fileResourceMetaSchema = z.object({
  kind: z.enum(ResourceKind),
  label: z.string().trim().max(LIMITS.resourceLabel.max).optional(),
});

export const changeSummarySchema = z
  .string()
  .trim()
  .min(LIMITS.changeSummary.min, "Describe what changed in a sentence (at least 10 characters).")
  .max(LIMITS.changeSummary.max);

export const moderationReturnSchema = z
  .string()
  .trim()
  .min(30, "Write at least 30 characters so the creator knows what to improve.")
  .max(2000);
