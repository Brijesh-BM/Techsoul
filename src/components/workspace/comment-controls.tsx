"use client";

import { Pin, PinOff } from "lucide-react";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import type { CommentKind } from "@/generated/prisma/enums";
import {
  deleteCommentAction,
  editCommentAction,
  pinClarificationAction,
  postCommentAction,
  unpinClarificationAction,
} from "@/modules/workspace/actions";
import { COMMENT_KIND_LABELS, LIMITS } from "@/modules/workspace/rules";

/** New comment or reply (v1 §8.5). Top-level comments choose a kind: comment, question or suggestion. */
export function CommentForm({
  problemId,
  parentId,
  autoFocus,
  onDone,
}: {
  problemId: string;
  parentId?: string;
  autoFocus?: boolean;
  onDone?: () => void;
}) {
  const [state, action, pending] = useActionState(postCommentAction, initialFormState);
  const [kind, setKind] = useState<CommentKind>("QUESTION");
  const [key, setKey] = useState(0);

  useEffect(() => {
    if (!state.ok) return;
    setKey((k) => k + 1); // eslint-disable-line react-hooks/set-state-in-effect -- reset the form after posting
    onDone?.();
  }, [state, onDone]);

  return (
    <form action={action} key={key} className="flex flex-col gap-2">
      <input type="hidden" name="problemId" value={problemId} />
      {parentId && <input type="hidden" name="parentId" value={parentId} />}
      {!parentId && (
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Kind of post">
          {(Object.keys(COMMENT_KIND_LABELS) as CommentKind[]).map((k) => (
            <label
              key={k}
              className={cn(
                "cursor-pointer rounded-sm border px-2.5 py-1 text-[13px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/10",
                kind === k ? "border-foreground bg-surface font-medium" : "border-border text-muted hover:text-foreground",
              )}
            >
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
              {COMMENT_KIND_LABELS[k]}
            </label>
          ))}
        </div>
      )}
      <FormMessage state={state.ok ? {} : { ...state, fieldErrors: undefined }} />
      <Textarea
        name="body"
        rows={parentId ? 3 : 4}
        maxLength={LIMITS.comment.max}
        defaultValue={state.ok ? "" : state.values?.body}
        invalid={!!state.fieldErrors?.body}
        aria-label={parentId ? "Your reply" : "Your comment"}
        autoFocus={autoFocus}
        placeholder={parentId ? "Write a reply…" : "Ask a clarifying question, suggest something, or discuss the problem. Mention people with @username."}
      />
      {state.fieldErrors?.body && <p className="text-[13px] text-danger" role="alert">{state.fieldErrors.body}</p>}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-subtle">Markdown supported. Discussion is not a solution — solutions are submitted separately.</span>
        <div className="flex gap-2">
          {onDone && (
            <Button type="button" variant="ghost" size="sm" onClick={onDone}>Cancel</Button>
          )}
          <Button type="submit" size="sm" loading={pending}>{parentId ? "Reply" : "Post"}</Button>
        </div>
      </div>
    </form>
  );
}

/**
 * Wraps a server-rendered comment body with its actions: reply, edit and delete (own comments),
 * and pin / unpin as a clarification (problem creator only).
 */
export function CommentControls({
  problemId,
  commentId,
  rawBody,
  canReply,
  canEdit,
  canPin,
  pinned,
  children,
}: {
  problemId: string;
  commentId: string;
  rawBody: string;
  canReply: boolean;
  canEdit: boolean;
  canPin: boolean;
  pinned: boolean;
  children: ReactNode;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "reply">("view");
  const [editState, edit, editing] = useActionState(editCommentAction, initialFormState);
  const [deleteState, remove, deleting] = useActionState(deleteCommentAction, initialFormState);
  const [pinState, pin, pinning] = useActionState(pinned ? unpinClarificationAction : pinClarificationAction, initialFormState);

  useEffect(() => {
    if (editState.ok) setMode("view"); // eslint-disable-line react-hooks/set-state-in-effect
  }, [editState]);

  const message = [editState, deleteState, pinState].find((s) => s.message && !s.ok);

  return (
    <>
      {mode === "edit" ? (
        <form action={edit} className="flex flex-col gap-2">
          <input type="hidden" name="commentId" value={commentId} />
          <Textarea name="body" rows={4} defaultValue={rawBody} maxLength={LIMITS.comment.max} aria-label="Edit comment" autoFocus invalid={!!editState.fieldErrors?.body} />
          {editState.fieldErrors?.body && <p className="text-[13px] text-danger" role="alert">{editState.fieldErrors.body}</p>}
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={editing}>Save</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setMode("view")}>Cancel</Button>
          </div>
        </form>
      ) : (
        children
      )}

      {message && <FormMessage state={message} />}

      {mode !== "edit" && (canReply || canEdit || canPin) && (
        <div className="flex flex-wrap items-center gap-1 text-[13px]">
          {canReply && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setMode(mode === "reply" ? "view" : "reply")} aria-expanded={mode === "reply"}>
              Reply
            </Button>
          )}
          {canEdit && (
            <>
              <Button type="button" variant="ghost" size="sm" onClick={() => setMode("edit")}>Edit</Button>
              <form action={remove} onSubmit={(e) => { if (!window.confirm("Delete this comment?")) e.preventDefault(); }}>
                <input type="hidden" name="commentId" value={commentId} />
                <Button type="submit" variant="ghost" size="sm" loading={deleting}>Delete</Button>
              </form>
            </>
          )}
          {canPin && (
            <form action={pin}>
              <input type="hidden" name="commentId" value={commentId} />
              <Button type="submit" variant="ghost" size="sm" loading={pinning} title={pinned ? "Remove from the requirements" : "Add to the requirements as a clarification"}>
                {pinned ? <><PinOff aria-hidden /> Unpin</> : <><Pin aria-hidden /> Pin as clarification</>}
              </Button>
            </form>
          )}
        </div>
      )}

      {mode === "reply" && (
        <div className="mt-2 border-l-2 border-border pl-4">
          <CommentForm problemId={problemId} parentId={commentId} autoFocus onDone={() => setMode("view")} />
        </div>
      )}
    </>
  );
}
