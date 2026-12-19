/**
 * Publishes the practice challenges, each with its code attached as a zip.
 *
 *   npm run db:seed:challenges -- --owner you@yourteam.com   # a real, verified account: it reviews the answers
 *   npm run db:seed:challenges -- --dry-run                  # validate only, write nothing
 *
 * Needs the database and object storage. Safe to run repeatedly: existing challenges are left alone.
 */
import "dotenv/config";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { generateToken } from "../src/lib/crypto";
import { putObject } from "../src/modules/files/storage";
import { evaluateProblem } from "../src/modules/problems/quality";
import { parseTemplateFields } from "../src/modules/problems/template-fields";
import { publishSeedProblem } from "./publish-seed";
import { challenges, readme, toProblem, type Challenge } from "./seed-data/challenges";
import { zip } from "./seed-data/zip";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

function bundle(c: Challenge): Buffer {
  const dir = path.join(process.cwd(), "challenges", c.key);
  const files = readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .sort()
    .map((name) => ({ name: `${c.key}/${name}`, data: readFileSync(path.join(dir, name)) }));
  return zip([{ name: `${c.key}/README.md`, data: Buffer.from(readme(c)) }, ...files]);
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const i = process.argv.indexOf("--owner");
  const email = i >= 0 ? process.argv[i + 1]?.trim().toLowerCase() : undefined;
  if (!email && !dryRun) throw new Error("Pass --owner <email>: someone has to review the answers.");

  const [categories, domains, technologies, templates] = await Promise.all([
    prisma.category.findMany({ select: { id: true, slug: true } }),
    prisma.domain.findMany({ select: { id: true, slug: true } }),
    prisma.technology.findMany({ where: { isApproved: true }, select: { id: true, slug: true } }),
    prisma.problemTemplate.findMany({ where: { isActive: true }, select: { id: true, version: true, fields: true, domainId: true } }),
  ]);

  // Validate everything before writing anything.
  const plan = challenges.map((c) => {
    const p = toProblem(c);
    const dId = domains.find((d) => d.slug === c.domain)?.id;
    const cId = categories.find((x) => x.slug === p.category)?.id;
    const template = templates.find((t) => t.domainId === dId);
    if (!dId || !cId || !template) throw new Error(`${c.key}: run npm run db:seed first.`);
    const techIds = p.tech.map((slug) => {
      const id = technologies.find((t) => t.slug === slug)?.id;
      if (!id) throw new Error(`${c.key}: unknown technology ${slug}`);
      return id;
    });
    const report = evaluateProblem(
      {
        title: p.title, summary: p.summary, description: p.description, currentBehavior: p.current, expectedBehavior: p.expected,
        attempted: p.attempted, constraints: null, difficulty: p.difficulty, estimatedEffort: p.effort, templateData: p.template,
        authorizationStatement: null, authorizationConfirmedAt: null, expectedOutcome: p.outcome, helpLevel: p.help, deadlineAt: null,
        criteria: p.criteria, technologyCount: techIds.length, resourceCount: 1,
      },
      { templateFields: parseTemplateFields(template.fields), needsAuthorization: false, trustLevel: 3 },
    );
    if (!report.canPublish || report.secrets.length) {
      throw new Error(`${c.key} fails the quality checklist: ${report.items.filter((x) => !x.ok && x.level === "required").map((x) => x.label).join("; ")}`);
    }
    return { c, data: bundle(c), seed: { p, domain: c.domain, dId, cId, techIds, template } };
  });
  console.log(`Validated ${plan.length} challenges.`);
  if (dryRun) return;

  const owner = await prisma.user.findUnique({ where: { email }, select: { id: true, username: true, status: true, emailVerifiedAt: true } });
  if (!owner) throw new Error(`No account with email ${email}. Sign up first, then rerun.`);
  if (owner.status !== "ACTIVE" || !owner.emailVerifiedAt) throw new Error(`${email} must be active and verified.`);

  let created = 0;
  const start = Date.now();
  for (const [index, { c, data, seed }] of plan.entries()) {
    const id = `challenge-${c.key}`;
    if (!(await prisma.problem.findUnique({ where: { id }, select: { id: true } }))) {
      await publishSeedProblem(prisma, owner, id, new Date(start - (plan.length - index) * 60_000), seed);
      created++;
    }
    // Checked separately, so a run that stopped between the two can be completed.
    if (await prisma.problemResource.count({ where: { problemId: id } })) continue;
    const key = `problem-resources/${generateToken(24)}`;
    await putObject(key, data, "application/zip");
    await prisma.problemResource.create({
      data: {
        problem: { connect: { id } },
        kind: "CODE",
        label: "Starter code and tests",
        order: 0,
        file: {
          create: {
            key, ownerId: owner.id, originalName: `${c.key}.zip`, extension: "zip", mimeType: "application/zip",
            size: data.length, sha256: createHash("sha256").update(data).digest("hex"), scanStatus: "CLEAN",
          },
        },
      },
    });
  }
  console.log(`Challenges: ${created} created, ${plan.length - created} already present. Owner: @${owner.username}.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
