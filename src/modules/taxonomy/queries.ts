import "server-only";
import { db } from "@/lib/db";

/** Active domains in display order (launch-featured first within sort order). */
export async function listActiveDomains() {
  return db.domain.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      icon: true,
      launchStatus: true,
    },
  });
}

/** Active problem types (v1 §6.1) in display order. */
export async function listActiveCategories() {
  return db.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }],
    select: { id: true, slug: true, name: true, description: true, icon: true, suggestedDomainSlug: true },
  });
}
