import "server-only";
import { db } from "@/lib/db";
import { loadCards } from "@/modules/discovery/search";
import { PUBLIC_STATUSES } from "@/modules/problems/constants";

/** The user's saved problems, most recently saved first. Problems no longer public are left out. */
export async function listBookmarkedProblems(userId: string) {
  const rows = await db.bookmark.findMany({
    where: { userId, problem: { status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" } },
    orderBy: { createdAt: "desc" },
    select: { problemId: true },
    take: 200,
  });
  return loadCards(rows.map((r) => r.problemId), userId);
}

export async function isBookmarked(userId: string, problemId: string): Promise<boolean> {
  return (await db.bookmark.count({ where: { userId, problemId } })) > 0;
}
