import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { env } from "@/lib/env";
import { listPublicProblemsForSitemap } from "@/modules/problems/queries";

/** Public problems are indexable (Blueprint C16); drafts, pending and removed problems never appear. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // generated per request from the database
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const problems = await listPublicProblemsForSitemap();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/explore`, changeFrequency: "hourly", priority: 0.9 },
    ...["/about", "/for-teams", "/faq", "/contact", "/terms", "/privacy"].map((path) => ({ url: `${base}${path}`, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...problems.map((p) => ({
      url: `${base}/problems/${p.id}`,
      lastModified: p.lastActivityAt ?? p.revisedAt ?? undefined,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
