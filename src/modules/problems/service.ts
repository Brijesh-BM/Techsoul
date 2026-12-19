import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ProblemStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { canonicalJson } from "@/lib/json";
import { recordAudit } from "@/modules/audit/service";
import { ACTIVE_STATUSES, requiresAuthorization } from "./constants";
import { planCriteria, type CriterionInput } from "./criteria";
import { evaluateProblem, type ProblemDraft, type QualityReport } from "./quality";
import { parseTemplateFields, type TemplateField } from "./template-fields";

/** Everything needed to edit, evaluate or snapshot a problem. */
export const problemEditInclude = {
  category: { select: { id: true, slug: true, name: true } },
  domain: { select: { id: true, slug: true, name: true } },
  template: { select: { id: true, version: true, fields: true } },
  technologies: { select: { technologyId: true } },
  criteria: { orderBy: { order: "asc" }, select: { id: true, text: true, required: true } },
  resources: {
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    include: { file: { select: { id: true, originalName: true, extension: true, size: true, scanStatus: true } } },
  },
  // Pinned clarifications are part of the requirements (Blueprint D.4, E.3).
  clarifications: {
    where: { unpinnedAt: null },
    orderBy: { createdAt: "asc" },
    select: { id: true, comment: { select: { body: true } } },
  },
} satisfies Prisma.ProblemInclude;

export type EditableProblem = Prisma.ProblemGetPayload<{ include: typeof problemEditInclude }>;

export async function getOwnedProblem(problemId: string, userId: string): Promise<EditableProblem | null> {
  if (!problemId || problemId.length > 40) return null;
  return db.problem.findFirst({ where: { id: problemId, creatorId: userId }, include: problemEditInclude });
}

/** The active template for a domain (Blueprint E.5), if any. */
export async function getTemplateForDomain(domainId: string) {
  return db.problemTemplate.findFirst({
    where: { domainId, isActive: true },
    orderBy: { version: "desc" },
    select: { id: true, version: true, fields: true },
  });
}

export function templateFieldsOf(problem: Pick<EditableProblem, "template">): TemplateField[] {
  return problem.template ? parseTemplateFields(problem.template.fields) : [];
}

export function templateDataOf(problem: Pick<EditableProblem, "templateData">): Record<string, unknown> {
  const data = problem.templateData;
  return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
}

export function toDraft(problem: EditableProblem): ProblemDraft {
  return {
    isQuick: problem.isQuick,
    title: problem.title,
    summary: problem.summary,
    description: problem.description,
    currentBehavior: problem.currentBehavior,
    expectedBehavior: problem.expectedBehavior,
    attempted: problem.attempted,
    constraints: problem.constraints,
    difficulty: problem.difficulty,
    estimatedEffort: problem.estimatedEffort,
    templateData: templateDataOf(problem),
    authorizationStatement: problem.authorizationStatement,
    authorizationConfirmedAt: problem.authorizationConfirmedAt,
    expectedOutcome: problem.expectedOutcome,
    helpLevel: problem.helpLevel,
    deadlineAt: problem.deadlineAt,
    criteria: problem.criteria.map((c) => c.text),
    optionalCriteria: problem.criteria.filter((c) => !c.required).length,
    technologyCount: problem.technologies.length,
    resourceCount: problem.resources.length,
  };
}

export function evaluate(problem: EditableProblem, trustLevel: number): QualityReport {
  return evaluateProblem(toDraft(problem), {
    templateFields: templateFieldsOf(problem),
    needsAuthorization: requiresAuthorization(problem.category.slug, problem.domain.slug),
    trustLevel,
  });
}

/**
 * The requirement-defining content of a problem (Blueprint E.3). Two equal snapshots mean
 * no meaningful change; a different snapshot becomes a new ProblemRevision.
 */
export function snapshotOf(problem: EditableProblem) {
  return {
    title: problem.title,
    summary: problem.summary,
    description: problem.description,
    currentBehavior: problem.currentBehavior,
    expectedBehavior: problem.expectedBehavior,
    attempted: problem.attempted,
    constraints: problem.constraints,
    difficulty: problem.difficulty,
    estimatedEffort: problem.estimatedEffort,
    category: problem.category.slug,
    domain: problem.domain.slug,
    technologyIds: problem.technologies.map((t) => t.technologyId).sort(),
    templateVersion: problem.templateVersion,
    templateData: templateDataOf(problem),
    authorizationStatement: problem.authorizationStatement,
    expectedOutcome: problem.expectedOutcome,
    helpLevel: problem.helpLevel,
    deadlineAt: problem.deadlineAt?.toISOString() ?? null,
    criteria: problem.criteria.map((c) => c.text),
    optionalCriteria: problem.criteria.filter((c) => !c.required).map((c) => c.text),
    clarifications: problem.clarifications.map((c) => c.comment.body),
  };
}

export type ProblemSnapshot = ReturnType<typeof snapshotOf>;

/** Fields of the snapshot that differ, for the activity record and change notices. */
export function changedFields(before: ProblemSnapshot, after: ProblemSnapshot): string[] {
  return (Object.keys(after) as (keyof ProblemSnapshot)[]).filter(
    (k) => canonicalJson(before[k]) !== canonicalJson(after[k]),
  );
}

/** Applies an edited criteria list, updating kept rows in place so their ids survive. */
export async function saveCriteria(tx: Prisma.TransactionClient, problemId: string, next: CriterionInput[]) {
  const existing = await tx.acceptanceCriterion.findMany({ where: { problemId }, select: { id: true } });
  const plan = planCriteria(existing.map((c) => c.id), next);
  if (plan.remove.length) await tx.acceptanceCriterion.deleteMany({ where: { problemId, id: { in: plan.remove } } });
  for (const { id, ...data } of plan.update) await tx.acceptanceCriterion.update({ where: { id }, data });
  if (plan.create.length) await tx.acceptanceCriterion.createMany({ data: plan.create.map((c) => ({ ...c, problemId })) });
}

/** Validates referenced taxonomy ids (active / approved only). */
export async function taxonomyExists(input: { categoryId: string; domainId: string; technologyIds: string[] }) {
  const [category, domain, techCount] = await Promise.all([
    db.category.findFirst({ where: { id: input.categoryId, isActive: true }, select: { id: true } }),
    db.domain.findFirst({ where: { id: input.domainId, isActive: true }, select: { id: true } }),
    db.technology.count({ where: { id: { in: input.technologyIds }, isApproved: true } }),
  ]);
  return Boolean(category && domain && techCount === input.technologyIds.length);
}

/**
 * First-post moderation (Blueprint C10): opt-in via FIRST_POST_MODERATION=true.
 * By default, verified users passing the automated quality checklist publish directly so
 * Day-1 activation isn't blocked on manual staff review. Moderators and admins always bypass it.
 */
export async function needsModeration(userId: string, role: string): Promise<boolean> {
  if (!env.FIRST_POST_MODERATION) return false;
  if (role === "MODERATOR" || role === "ADMIN") return false;
  const approved = await db.problem.count({ where: { creatorId: userId, publishedAt: { not: null } } });
  return approved === 0;
}

/** Make a problem public: revision 1, PROBLEM_CREATED activity, status OPEN (Blueprint D.2). */
export async function goLive(
  tx: Prisma.TransactionClient,
  problem: EditableProblem,
  actorId: string,
) {
  const now = new Date();
  await tx.problem.update({
    where: { id: problem.id },
    data: { status: "OPEN", publishedAt: now, lastActivityAt: now, currentRevision: 1, revisedAt: now, moderationNote: null },
  });
  await tx.problemRevision.create({
    data: {
      problemId: problem.id,
      number: 1,
      authorId: problem.creatorId,
      changeSummary: "Published",
      snapshot: snapshotOf(problem) as Prisma.InputJsonValue,
    },
  });
  await tx.problemActivity.create({
    data: { problemId: problem.id, actorId: problem.creatorId, type: "PROBLEM_CREATED", createdAt: now },
  });
  await recordAudit(
    { actorId, action: "problems.problem.publish", targetType: "Problem", targetId: problem.id },
    tx,
  );
}

export function isActive(status: ProblemStatus) {
  return ACTIVE_STATUSES.includes(status);
}

/** Total stored bytes of a problem's uploaded resources (E.9 per-problem limit). */
export async function resourceBytes(problemId: string): Promise<number> {
  const result = await db.fileObject.aggregate({
    where: { problemResources: { some: { problemId } } },
    _sum: { size: true },
  });
  return result._sum.size ?? 0;
}

/**
 * Records a requirement change (Blueprint E.3): reloads the problem inside the transaction,
 * stores revision N+1 with its snapshot and an activity entry. Returns the new number.
 */
export async function createRevision(
  tx: Prisma.TransactionClient,
  problemId: string,
  authorId: string,
  changeSummary: string,
  activity: { type: "PROBLEM_UPDATED" | "CLARIFICATION_PINNED" | "CLARIFICATION_UNPINNED"; data?: Prisma.InputJsonObject },
): Promise<number> {
  const problem = await tx.problem.findUniqueOrThrow({ where: { id: problemId }, include: problemEditInclude });
  const number = problem.currentRevision + 1;
  const now = new Date();
  await tx.problem.update({ where: { id: problemId }, data: { currentRevision: number, revisedAt: now, lastActivityAt: now } });
  await tx.problemRevision.create({
    data: { problemId, number, authorId, changeSummary, snapshot: snapshotOf(problem) as Prisma.InputJsonValue },
  });
  await tx.problemActivity.create({
    data: { problemId, actorId: authorId, type: activity.type, data: { revision: number, summary: changeSummary, ...activity.data }, createdAt: now },
  });
  return number;
}

/** Record an uploaded file as a problem resource (the bytes are already stored). */
export async function createFileResource(
  problem: Pick<EditableProblem, "id" | "status" | "resources">,
  ownerId: string,
  meta: { kind: Prisma.ProblemResourceCreateInput["kind"]; label: string },
  stored: { key: string; originalName: string; extension: string; mimeType: string; size: number; sha256: string },
) {
  const resource = await db.problemResource.create({
    data: {
      problem: { connect: { id: problem.id } },
      kind: meta.kind,
      label: meta.label,
      order: problem.resources.length,
      // MVP: allowlist + content check + scan hook passed (Blueprint E.9).
      file: { create: { ...stored, ownerId, scanStatus: "CLEAN" as const } },
    },
    select: { id: true },
  });
  if (problem.status !== "DRAFT") await db.problem.update({ where: { id: problem.id }, data: { lastActivityAt: new Date() } });
  return resource;
}
