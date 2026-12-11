"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { cn } from "@/lib/cn";
import { setBookmarkAction } from "@/modules/bookmarks/actions";

/** Save / unsave a problem (v1 §16.1). Updates instantly and rolls back if the server refuses. */
export function BookmarkButton({
  problemId,
  initial,
  signedIn,
  returnTo,
  withLabel = false,
}: {
  problemId: string;
  initial: boolean;
  signedIn: boolean;
  returnTo: string;
  withLabel?: boolean;
}) {
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const label = saved ? "Saved" : "Save";
  const className = cn(
    "inline-flex shrink-0 items-center gap-1.5 rounded-md text-[13px] font-medium transition-colors",
    withLabel ? "h-8 border border-border px-2.5 hover:bg-surface" : "size-8 justify-center hover:bg-surface",
    saved ? "text-foreground" : "text-muted hover:text-foreground",
  );
  const Icon = saved ? BookmarkCheck : Bookmark;

  if (!signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className={className} aria-label="Sign in to save this problem" title="Sign in to save">
        <Icon className="size-4" aria-hidden />
        {withLabel && "Save"}
      </Link>
    );
  }

  return (
    <span className="inline-flex flex-col items-end">
      <button
        type="button"
        className={className}
        aria-pressed={saved}
        aria-label={saved ? "Remove from bookmarks" : "Save to bookmarks"}
        title={saved ? "Remove from bookmarks" : "Save to bookmarks"}
        disabled={pending}
        onClick={() => {
          const next = !saved;
          setSaved(next);
          setError(null);
          startTransition(async () => {
            const result = await setBookmarkAction(problemId, next);
            if (!result.ok) {
              setSaved(result.bookmarked);
              setError(result.error ?? "Couldn't save. Try again.");
            }
          });
        }}
      >
        <Icon className="size-4" aria-hidden />
        {withLabel && label}
      </button>
      {error && <span className="text-xs text-danger" role="alert">{error}</span>}
    </span>
  );
}
