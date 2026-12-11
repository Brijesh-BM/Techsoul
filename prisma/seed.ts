/**
 * Seeds the configurable taxonomy and domain templates. Safe to run repeatedly (upserts by slug/key).
 * Run with: npm run db:seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { categories, domains, slugify, technologies } from "./seed-data/taxonomy";
import { templates } from "./seed-data/templates";
import { licenses } from "./seed-data/licenses";
import { canonicalJson } from "../src/lib/json";
import { templateFieldsSchema } from "../src/modules/problems/template-fields";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  for (const [index, domain] of domains.entries()) {
    await prisma.domain.upsert({
      where: { slug: domain.slug },
      update: { ...domain, sortOrder: index },
      create: { ...domain, sortOrder: index },
    });
  }

  for (const [index, category] of categories.entries()) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: { ...category, sortOrder: index },
      create: { ...category, sortOrder: index },
    });
  }

  const domainIds = new Map(
    (await prisma.domain.findMany({ select: { id: true, slug: true } })).map((d) => [d.slug, d.id]),
  );

  for (const [name, kind, domainSlugs] of technologies) {
    const slug = slugify(name);
    const technology = await prisma.technology.upsert({
      where: { slug },
      update: { name, kind },
      create: { slug, name, kind },
    });
    for (const domainSlug of domainSlugs) {
      const domainId = domainIds.get(domainSlug);
      if (!domainId) throw new Error(`Unknown domain "${domainSlug}" for technology "${name}"`);
      await prisma.domainTechnology.upsert({
        where: { domainId_technologyId: { domainId, technologyId: technology.id } },
        update: {},
        create: { domainId, technologyId: technology.id },
      });
    }
  }

  // Templates are versioned (Blueprint E.5): a changed field list bumps the version, so
  // problems keep a record of which version they were written against.
  for (const template of templates) {
    const fields = templateFieldsSchema.parse(template.fields);
    const domainId = domainIds.get(template.domainSlug);
    if (!domainId) throw new Error(`Unknown domain "${template.domainSlug}" for template "${template.key}"`);
    const existing = await prisma.problemTemplate.findUnique({ where: { key: template.key } });
    if (!existing) {
      await prisma.problemTemplate.create({ data: { key: template.key, name: template.name, domainId, fields } });
    } else if (canonicalJson(existing.fields) !== canonicalJson(fields) || existing.name !== template.name) {
      await prisma.problemTemplate.update({
        where: { id: existing.id },
        data: { name: template.name, domainId, fields, version: { increment: 1 } },
      });
    }
  }

  for (const [index, license] of licenses.entries()) {
    await prisma.license.upsert({
      where: { id: license.id },
      update: { name: license.name, summary: license.summary, url: license.url, sortOrder: index },
      create: { ...license, sortOrder: index },
    });
  }

  const [d, c, t, pt] = await Promise.all([
    prisma.domain.count(),
    prisma.category.count(),
    prisma.technology.count(),
    prisma.problemTemplate.count(),
  ]);
  console.log(`Seeded taxonomy: ${d} domains, ${c} problem types, ${t} technologies, ${pt} templates.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
