import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

/** Crawl public pages only (Blueprint C16). Private pages also check authorization on every request. */
export default function robots(): MetadataRoute.Robots {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/", "/media/", "/home", "/my-problems", "/my-solutions", "/bookmarks", "/notifications",
        "/settings", "/onboarding", "/moderation", "/problems/new", "/problems/*/edit", "/profile",
        "/login", "/signup", "/forgot-password", "/reset-password", "/verify-email", "/styleguide",
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
