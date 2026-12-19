import "server-only";
import { db } from "@/lib/db";

/** Visible contributions of a problem, oldest first so the investigation reads in order. */
export async function listContributions(problemId: string) {
  return db.contribution.findMany({
    where: { problemId, removedAt: null },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: {
      id: true,
      kind: true,
      title: true,
      body: true,
      url: true,
      usefulAt: true,
      createdAt: true,
      authorId: true,
      author: { select: { username: true, profile: { select: { displayName: true } } } },
    },
  });
}

export type ContributionItem = Awaited<ReturnType<typeof listContributions>>[number];
