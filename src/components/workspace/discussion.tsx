import { MessagesSquare, Pin } from "lucide-react";
import Link from "next/link";
import { age } from "@/components/discovery/problem-card";
import { Markdown } from "@/components/problems/markdown";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import { COMMENT_KIND_LABELS } from "@/modules/workspace/rules";
import type { CommentThread, Workspace } from "@/modules/workspace/queries";
import { CommentControls, CommentForm } from "./comment-controls";
import { ReportButton } from "@/components/moderation/report-button";

type Viewer = { id: string; verified: boolean } | null;
type Comment = Omit<CommentThread, "replies">;

/** Discussion tab (v1 §8.5): questions, comments and suggestions with one level of replies. */
export function Discussion({
  problemId,
  creatorId,
  workspace,
  viewer,
  open,
}: {
  problemId: string;
  creatorId: string;
  workspace: Workspace;
  viewer: Viewer;
  /** Whether new comments are accepted (active problem). */
  open: boolean;
}) {
  const now = new Date();
  const canPost = open && viewer?.verified;

  return (
    <div className="flex flex-col gap-6 pt-6">
      {canPost ? (
        <CommentForm problemId={problemId} />
      ) : (
        <p className="rounded-md bg-surface px-4 py-3 text-sm text-muted">
          {!open ? (
            "Discussion is closed for this problem."
          ) : !viewer ? (
            <>
              <Link href={`/login?next=${encodeURIComponent(`/problems/${problemId}?tab=discussion`)}`} className="font-medium text-foreground underline underline-offset-2">
                Sign in
              </Link>{" "}
              to ask a question or join the discussion.
            </>
          ) : (
            <>
              <Link href="/settings" className="font-medium text-foreground underline underline-offset-2">Verify your email</Link> to join the
              discussion.
            </>
          )}
        </p>
      )}

      {workspace.threads.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <MessagesSquare className="size-5 text-subtle" aria-hidden />
          <p className="text-sm text-muted">No discussion yet. Questions asked here help everyone working on the problem.</p>
        </div>
      ) : (
        <ol className="flex flex-col gap-4" aria-label="Discussion">
          {workspace.threads.map((thread) => (
            <li key={thread.id} id={`comment-${thread.id}`} className="rounded-lg border border-border p-4">
              <CommentItem comment={thread} problemId={problemId} creatorId={creatorId} viewer={viewer} open={open} now={now} mentions={workspace.knownMentions} topLevel />
              {thread.replies.length > 0 && (
                <ol className="mt-4 flex flex-col gap-4 border-l-2 border-border pl-4">
                  {thread.replies.map((reply) => (
                    <li key={reply.id} id={`comment-${reply.id}`}>
                      <CommentItem comment={reply} problemId={problemId} creatorId={creatorId} viewer={viewer} open={open} now={now} mentions={workspace.knownMentions} />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function CommentItem({
  comment,
  problemId,
  creatorId,
  viewer,
  open,
  now,
  mentions,
  topLevel,
}: {
  comment: Comment;
  problemId: string;
  creatorId: string;
  viewer: Viewer;
  open: boolean;
  now: Date;
  mentions: string[];
  topLevel?: boolean;
}) {
  const name = comment.author.profile?.displayName ?? comment.author.username;
  const removed = Boolean(comment.removedAt);
  const deleted = Boolean(comment.deletedAt) || removed;
  const own = viewer?.id === comment.authorId;

  return (
    <article className="flex flex-col gap-2" aria-label={`Comment by ${name}`}>
      <header className="flex flex-wrap items-center gap-2 text-[13px]">
        <Avatar name={name} src={avatarUrl(comment.author.profile?.avatarKey)} size="sm" />
        <Link href={`/u/${comment.author.username}`} className="font-medium hover:underline">{name}</Link>
        {comment.byCreator && <Badge tone="dark">Creator</Badge>}
        {comment.byWorker && <Badge tone="outline">Working</Badge>}
        {topLevel && comment.kind !== "COMMENT" && !deleted && <Badge>{COMMENT_KIND_LABELS[comment.kind]}</Badge>}
        {comment.pinned && (
          <Badge tone="accent">
            <Pin className="size-3" aria-hidden /> Clarification · revision {comment.clarification?.revision}
          </Badge>
        )}
        <time dateTime={comment.createdAt.toISOString()} className="text-muted">{age(comment.createdAt, now)}</time>
        {comment.editedAt && !deleted && <span className="text-subtle">(edited)</span>}
      </header>

      <CommentControls
        problemId={problemId}
        commentId={comment.id}
        rawBody={deleted ? "" : comment.body}
        canReply={Boolean(topLevel && open && viewer?.verified)}
        canEdit={Boolean(own && open && !deleted && !comment.pinned && viewer?.verified)}
        canPin={Boolean(viewer?.id === creatorId && open && !deleted)}
        pinned={comment.pinned}
      >
        {deleted ? (
          <p className="text-sm text-subtle italic">{removed ? "This comment was removed by a moderator." : "This comment was deleted."}</p>
        ) : (
          <Markdown mentions={mentions}>{comment.body}</Markdown>
        )}
      </CommentControls>
      {viewer && !own && !deleted && <ReportButton targetType="COMMENT" targetId={comment.id} />}
    </article>
  );
}
