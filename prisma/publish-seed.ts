/** Publishes one seeded problem exactly like a real one: revision 1, activity and audit entry. */
import type { Prisma, PrismaClient } from "../src/generated/prisma/client";
import type { StarterProblem } from "./seed-data/launch";

export type SeedPlan = {
  p: StarterProblem;
  domain: string;
  dId: string;
  cId: string;
  techIds: string[];
  template: { id: string; version: number };
};

export async function publishSeedProblem(
  prisma: PrismaClient,
  owner: { id: string; username: string },
  id: string,
  publishedAt: Date,
  { p, domain, dId, cId, techIds, template }: SeedPlan,
) {
  const snapshot = {
    title: p.title, summary: p.summary, description: p.description, currentBehavior: p.current, expectedBehavior: p.expected,
    attempted: p.attempted, constraints: p.constraints ?? null, difficulty: p.difficulty, estimatedEffort: p.effort,
    category: p.category, domain, technologyIds: [...techIds].sort(), templateVersion: template.version, templateData: p.template,
    authorizationStatement: null, expectedOutcome: p.outcome, helpLevel: p.help, deadlineAt: null, criteria: p.criteria, clarifications: [],
  };
  await prisma.$transaction(async (tx) => {
    await tx.problem.create({
      data: {
        id,
        creatorId: owner.id,
        categoryId: cId,
        domainId: dId,
        status: "OPEN",
        title: p.title,
        summary: p.summary,
        description: p.description,
        currentBehavior: p.current,
        expectedBehavior: p.expected,
        attempted: p.attempted,
        constraints: p.constraints ?? null,
        difficulty: p.difficulty,
        estimatedEffort: p.effort,
        templateId: template.id,
        templateVersion: template.version,
        templateData: p.template as Prisma.InputJsonValue,
        expectedOutcome: p.outcome,
        helpLevel: p.help,
        publishedAt,
        revisedAt: publishedAt,
        lastActivityAt: publishedAt,
        currentRevision: 1,
        createdAt: publishedAt,
        technologies: { create: techIds.map((technologyId) => ({ technologyId })) },
        criteria: { create: p.criteria.map((text, order) => ({ text, order })) },
      },
    });
    await tx.problemRevision.create({
      data: { problemId: id, number: 1, authorId: owner.id, changeSummary: "Published", snapshot: snapshot as Prisma.InputJsonValue, createdAt: publishedAt },
    });
    await tx.problemActivity.create({ data: { problemId: id, actorId: owner.id, type: "PROBLEM_CREATED", createdAt: publishedAt } });
    await tx.auditLog.create({ data: { actorId: null, action: "problems.problem.seed", targetType: "Problem", targetId: id, metadata: { owner: owner.username } } });
  });
}
