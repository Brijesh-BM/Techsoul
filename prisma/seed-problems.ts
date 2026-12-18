/**
 * Seeds the launch content (Blueprint C4): 60 curated starter problems in Software Engineering
 * and AI/ML, published exactly like a real problem (revision 1, activity, audit entry).
 *
 *   npm run db:seed:problems -- --owner you@yourteam.com   # recommended: a real, verified account
 *   npm run db:seed:problems                                # creates a "Techsoul Starter Problems" account
 *   npm run db:seed:problems -- --dry-run                   # validate only, write nothing
 *
 * The owner reviews solutions to these problems, so use an account someone actually signs in to.
 * Safe to run repeatedly: existing starter problems are left untouched.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { evaluateProblem } from "../src/modules/problems/quality";
import { parseTemplateFields } from "../src/modules/problems/template-fields";
import { starterProblems } from "./seed-data/launch";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const STARTER_EMAIL = "starter-problems@techsoul.invalid";
const STARTER_USERNAME = "techsoul_starters";
const TERMS_VERSION = "draft-2026-12";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function resolveOwner(email: string | undefined) {
  if (email) {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, username: true, status: true, emailVerifiedAt: true },
    });
    if (!user) throw new Error(`No account with email ${email}. Sign up first, then rerun.`);
    if (user.status !== "ACTIVE" || !user.emailVerifiedAt) throw new Error(`${email} must be active and verified.`);
    return user;
  }
  const existing = await prisma.user.findUnique({ where: { email: STARTER_EMAIL }, select: { id: true, username: true } });
  if (existing) return existing;
  // No one can sign in with this password; set a real owner with --owner for reviewing solutions.
  const passwordHash = await hash(randomBytes(32).toString("base64url"), { memoryCost: 19456, timeCost: 2, parallelism: 1 });
  const now = new Date();
  return prisma.user.create({
    data: {
      email: STARTER_EMAIL,
      username: STARTER_USERNAME,
      usernameKey: STARTER_USERNAME,
      passwordHash,
      emailVerifiedAt: now,
      trustLevel: 2,
      ageConfirmedAt: now,
      termsAcceptedAt: now,
      termsVersion: TERMS_VERSION,
      onboardingCompletedAt: now,
      emailNotifications: false,
      profile: {
        create: {
          displayName: "Techsoul Starter Problems",
          headline: "Curated starter problems based on common, hard engineering challenges",
          bio: "These problems were written by the Techsoul team so solvers have real work from day one. They are composites of frequent industry problems, not a specific company's data.",
        },
      },
    },
    select: { id: true, username: true },
  });
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const [categories, domains, technologies, templates] = await Promise.all([
    prisma.category.findMany({ select: { id: true, slug: true } }),
    prisma.domain.findMany({ select: { id: true, slug: true } }),
    prisma.technology.findMany({ where: { isApproved: true }, select: { id: true, slug: true } }),
    prisma.problemTemplate.findMany({ where: { isActive: true }, select: { id: true, version: true, fields: true, domainId: true } }),
  ]);
  const categoryId = new Map(categories.map((c) => [c.slug, c.id]));
  const domainId = new Map(domains.map((d) => [d.slug, d.id]));
  const techId = new Map(technologies.map((t) => [t.slug, t.id]));

  // Validate everything before writing anything.
  const plan = starterProblems.flatMap(({ domain, problems }) => {
    const dId = domainId.get(domain);
    if (!dId) throw new Error(`Domain ${domain} missing — run npm run db:seed first.`);
    const template = templates.find((t) => t.domainId === dId);
    if (!template) throw new Error(`No template for ${domain}.`);
    return problems.map((p) => {
      const cId = categoryId.get(p.category);
      if (!cId) throw new Error(`${p.key}: unknown problem type ${p.category}`);
      const techIds = p.tech.map((slug) => {
        const id = techId.get(slug);
        if (!id) throw new Error(`${p.key}: unknown technology ${slug}`);
        return id;
      });
      const report = evaluateProblem(
        {
          title: p.title, summary: p.summary, description: p.description, currentBehavior: p.current, expectedBehavior: p.expected,
          attempted: p.attempted, constraints: p.constraints ?? null, difficulty: p.difficulty, estimatedEffort: p.effort,
          templateData: p.template, authorizationStatement: null, authorizationConfirmedAt: null, expectedOutcome: p.outcome,
          helpLevel: p.help, deadlineAt: null, criteria: p.criteria, technologyCount: techIds.length, resourceCount: 0, // starter problems ship without files or links, so don't claim any
        },
        { templateFields: parseTemplateFields(template.fields), needsAuthorization: false, trustLevel: 3 },
      );
      if (!report.canPublish || report.secrets.length) throw new Error(`${p.key} fails the quality checklist.`);
      return { p, domain, dId, cId, techIds, template };
    });
  });
  console.log(`Validated ${plan.length} starter problems.`);
  if (dryRun) return;

  const owner = await resolveOwner(arg("owner"));
  let created = 0;
  let skipped = 0;
  const start = Date.now();

  for (const [index, { p, domain, dId, cId, techIds, template }] of plan.entries()) {
    const id = `starter-${p.key}`;
    if (await prisma.problem.findUnique({ where: { id }, select: { id: true } })) {
      skipped++;
      continue;
    }
    // Stagger publish times by a minute so "Newest" has a stable, natural order.
    const publishedAt = new Date(start - (plan.length - index) * 60_000);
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
    created++;
  }
  console.log(`Starter problems: ${created} created, ${skipped} already present. Owner: @${owner.username}.`);
  if (!arg("owner")) {
    console.log("Note: the starter account can't sign in. Rerun with --owner <email> on a fresh database to own them with a real account.");
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
