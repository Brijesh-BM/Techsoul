import "server-only";
import type { CurrentUser } from "@/modules/auth/dal";
import { db } from "@/lib/db";
import { extractMentions, inactiveCutoff, isInactive } from "./rules";

const person = { username: true, profile: { select: { displayName: true, avatarKey: true } } } as const;

/**
 * Everything the workspace tabs need besides the Overview content (v1 §8.3–8.7).
 * The planned-approach note of each solver is returned to the problem creator only (D.4).
 */
export async function getWorkspace(problem: { id: string; creatorId: string; revisedAt: Date | null }, viewer: CurrentUser | null) {
  const isCreator = viewer?.id === problem.creatorId;
  const cutoff = inactiveCutoff();

  const [working, interestedCount, mine, comments, clarifications, activities] = await Promise.all([
    db.workspaceParticipant.findMany({
      where: { problemId: problem.id, kind: "WORKING", leftAt: null, lastActivityAt: { gte: cutoff } },
      orderBy: { startedAt: "asc" },
      select: { userId: true, etaAt: true, startedAt: true, planNote: true, user: { select: person } },
    }),
    db.workspaceParticipant.count({ where: { problemId: problem.id, kind: "INTERESTED", leftAt: null } }),
    viewer
      ? db.workspaceParticipant.findUnique({
          where: { problemId_userId: { problemId: problem.id, userId: viewer.id } },
          select: { kind: true, leftAt: true, etaAt: true, planNote: true, startedAt: true, lastActivityAt: true },
        })
      : null,
    db.comment.findMany({
      where: { problemId: problem.id },
      orderBy: { createdAt: "asc" },
      take: 1000,
      select: {
        id: true,
        parentId: true,
        kind: true,
        body: true,
        createdAt: true,
        editedAt: true,
        deletedAt: true,
        removedAt: true,
        authorId: true,
        author: { select: person },
        clarification: { select: { unpinnedAt: true, revision: true } },
      },
    }),
    db.clarification.findMany({
      where: { problemId: problem.id, unpinnedAt: null },
      orderBy: { createdAt: "asc" },
      select: { revision: true, createdAt: true, comment: { select: { id: true, body: true, author: { select: person } } } },
    }),
    db.problemActivity.findMany({
      where: { problemId: problem.id },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, type: true, data: true, createdAt: true, actor: { select: person } },
    }),
  ]);

  // Only link @mentions of people who exist.
  // Removed (moderation) comments are shown like deleted ones: the text is never sent.
  for (const c of comments) if (c.removedAt) c.body = "";
  const mentioned = [...new Set(comments.flatMap((c) => (c.deletedAt || c.removedAt ? [] : extractMentions(c.body))))];
  const known = mentioned.length
    ? new Set((await db.user.findMany({ where: { usernameKey: { in: mentioned }, status: "ACTIVE" }, select: { usernameKey: true } })).map((u) => u.usernameKey))
    : new Set<string>();

  const workingIds = new Set(working.map((w) => w.userId));
  type CommentRow = (typeof comments)[number] & { pinned: boolean; byCreator: boolean; byWorker: boolean };
  const enrich = (c: (typeof comments)[number]): CommentRow => ({
    ...c,
    pinned: Boolean(c.clarification && !c.clarification.unpinnedAt),
    byCreator: c.authorId === problem.creatorId,
    byWorker: workingIds.has(c.authorId),
  });
  const replies = new Map<string, CommentRow[]>();
  for (const c of comments) if (c.parentId) replies.set(c.parentId, [...(replies.get(c.parentId) ?? []), enrich(c)]);
  const threads = comments
    .filter((c) => !c.parentId)
    // Hide deleted or removed top-level comments that have no replies.
    .filter((c) => (!c.deletedAt && !c.removedAt) || replies.has(c.id))
    .map((c) => ({ ...enrich(c), replies: replies.get(c.id) ?? [] }));

  const viewerParticipation =
    mine && !mine.leftAt
      ? {
          ...mine,
          inactive: mine.kind === "WORKING" && isInactive(mine.lastActivityAt),
          requirementsChangedSinceStart: Boolean(mine.kind === "WORKING" && mine.startedAt && problem.revisedAt && problem.revisedAt > mine.startedAt),
        }
      : null;

  return {
    working: working.map((w) => ({ ...w, planNote: isCreator ? w.planNote : null })),
    interestedCount,
    viewerParticipation,
    threads,
    commentCount: comments.filter((c) => !c.deletedAt && !c.removedAt).length,
    knownMentions: [...known],
    clarifications,
    activities,
  };
}

export type Workspace = Awaited<ReturnType<typeof getWorkspace>>;
export type CommentThread = Workspace["threads"][number];
