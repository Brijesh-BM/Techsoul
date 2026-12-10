/**
 * Seeds the configurable taxonomy. Safe to run repeatedly (upserts by slug).
 * Run with: npm run db:seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { categories, domains, slugify, technologies } from "./seed-data/taxonomy";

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

  const [d, c, t] = await Promise.all([
    prisma.domain.count(),
    prisma.category.count(),
    prisma.technology.count(),
  ]);
  console.log(`Seeded taxonomy: ${d} domains, ${c} problem types, ${t} technologies.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
