"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/modules/auth/dal";
import { PUBLIC_STATUSES } from "@/modules/problems/constants";
import { consumeRateLimit } from "@/modules/rate-limit/service";

export type BookmarkResult = { ok: boolean; bookmarked: boolean; error?: string };

/**
 * Save or unsave a problem (v1 §16.1). Any signed-in user may bookmark (trust level 0, E.8).
 * Only public problems can be bookmarked. Idempotent: `save` states the desired end state.
 */
export async function setBookmarkAction(problemId: string, save: boolean): Promise<BookmarkResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, bookmarked: false, error: "Sign in to save problems." };
  if (typeof problemId !== "string" || problemId.length > 40) return { ok: false, bookmarked: false, error: "Unknown problem." };

  const limit = await consumeRateLimit(`bookmark:${user.id}`, 120, 3600);
  if (!limit.ok) return { ok: false, bookmarked: !save, error: "Too many changes. Try again later." };

  if (save) {
    const problem = await db.problem.findFirst({ where: { id: problemId, status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" }, select: { id: true } });
    if (!problem) return { ok: false, bookmarked: false, error: "This problem can't be saved." };
    await db.bookmark.upsert({
      where: { userId_problemId: { userId: user.id, problemId } },
      create: { userId: user.id, problemId },
      update: {},
    });
  } else {
    await db.bookmark.deleteMany({ where: { userId: user.id, problemId } });
  }
  revalidatePath("/bookmarks");
  return { ok: true, bookmarked: save };
}
