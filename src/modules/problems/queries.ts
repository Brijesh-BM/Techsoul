import "server-only";
import type { CurrentUser } from "@/modules/auth/dal";
import { db } from "@/lib/db";
import { PUBLIC_STATUSES } from "./constants";
import { parseTemplateFields } from "./template-fields";

const isModerator = (user: CurrentUser | null) => user?.role === "MODERATOR" || user?.role === "ADMIN";

/**
 * A problem as the given viewer may see it (Blueprint E.6), or null when it doesn't exist or
 * isn't visible: drafts → creator only; pending review → creator and moderators;
 * removed → moderators only; public statuses → everyone.
 */
export async function getProblemForViewer(id: string, viewer: CurrentUser | null) {
  if (!id || id.length > 40) return null;
  const problem = await db.problem.findUnique({
    where: { id },
    include: {
      creator: { select: { id: true, username: true, createdAt: true, profile: { select: { displayName: true, avatarKey: true, headline: true } } } },
      category: { select: { slug: true, name: true, icon: true } },
      domain: { select: { slug: true, name: true, icon: true, launchStatus: true } },
      template: { select: { fields: true } },
      technologies: { select: { technology: { select: { id: true, name: true, kind: true } } }, orderBy: { technology: { name: "asc" } } },
      criteria: { orderBy: { order: "asc" }, select: { id: true, text: true } },
      resources: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        include: { file: { select: { id: true, originalName: true, extension: true, size: true, scanStatus: true } } },
      },
      moderations: { orderBy: { createdAt: "desc" }, take: 1, select: { decision: true, note: true, createdAt: true } },
    },
  });
  if (!problem) return null;

  const isCreator = viewer?.id === problem.creatorId;
  const visible =
    PUBLIC_STATUSES.includes(problem.status) ||
    (problem.status === "DRAFT" && isCreator) ||
    (problem.status === "PENDING_REVIEW" && (isCreator || isModerator(viewer))) ||
    (problem.status === "REMOVED" && isModerator(viewer));
  if (!visible) return null;

  return {
    ...problem,
    templateFields: problem.template ? parseTemplateFields(problem.template.fields) : [],
    isCreator,
    viewerIsModerator: isModerator(viewer),
  };
}

export type ProblemView = NonNullable<Awaited<ReturnType<typeof getProblemForViewer>>>;

/** The creator's own problems, newest activity first (v1 §5.4 basic list; full dashboard in Phase 7). */
export async function listMyProblems(userId: string) {
  return db.problem.findMany({
    where: { creatorId: userId, status: { not: "REMOVED" } },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      summary: true,
      status: true,
      moderationNote: true,
      publishedAt: true,
      updatedAt: true,
      category: { select: { name: true } },
      domain: { select: { name: true } },
    },
    take: 200,
  });
}

/** First-post moderation queue (Blueprint C10), oldest first. */
export async function listPendingProblems() {
  return db.problem.findMany({
    where: { status: "PENDING_REVIEW" },
    orderBy: { submittedForReviewAt: "asc" },
    select: {
      id: true,
      title: true,
      summary: true,
      submittedForReviewAt: true,
      category: { select: { name: true } },
      domain: { select: { name: true } },
      creator: { select: { username: true, createdAt: true, profile: { select: { displayName: true } } } },
    },
    take: 100,
  });
}

export async function countPendingProblems() {
  return db.problem.count({ where: { status: "PENDING_REVIEW" } });
}

export type SimilarProblem = { id: string; title: string; status: string };

/**
 * Similar public problems for a title being typed (Blueprint C10, D.2 step 2).
 * Uses PostgreSQL full-text search: any of the words may match, ranked by relevance.
 */
export async function findSimilarProblems(query: string, excludeId?: string): Promise<SimilarProblem[]> {
  const words = query
    .toLowerCase()
    .normalize("NFKC")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 3)
    .slice(0, 12);
  if (words.length < 2) return [];
  const tsquery = words.join(" | ");

  return db.$queryRaw<SimilarProblem[]>`
    SELECT id, title, status::text AS status
    FROM problems, to_tsquery('english', ${tsquery}) AS q
    WHERE "searchVector" @@ q
      AND status::text = ANY(${PUBLIC_STATUSES as string[]})
      AND id <> ${excludeId ?? ""}
    ORDER BY ts_rank("searchVector", q) DESC, "publishedAt" DESC
    LIMIT 5`;
}

/** Title and summary of a public problem, for page metadata (Blueprint C16). Null if not public. */
export async function getPublicProblemMeta(id: string) {
  if (!id || id.length > 40) return null;
  return db.problem.findFirst({
    where: { id, status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" },
    select: { title: true, summary: true, publishedAt: true, revisedAt: true },
  });
}

/** Every public problem, for the sitemap (Blueprint C16). */
export async function listPublicProblemsForSitemap() {
  return db.problem.findMany({
    where: { status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" },
    orderBy: { publishedAt: "desc" },
    select: { id: true, revisedAt: true, lastActivityAt: true },
    take: 50_000,
  });
}
