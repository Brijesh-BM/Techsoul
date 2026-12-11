import { CalendarClock, History, Pin } from "lucide-react";
import Link from "next/link";
import { age } from "@/components/discovery/problem-card";
import { formatDate } from "@/components/problems/problem-overview";
import { Markdown } from "@/components/problems/markdown";
import { Avatar } from "@/components/ui/avatar";
import type { ProblemActivityType } from "@/generated/prisma/enums";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import type { Workspace } from "@/modules/workspace/queries";
import { describeActivity } from "@/modules/workspace/rules";

/** Pinned clarifications: part of the requirements (Blueprint D.4). Shown on the Overview. */
export function Clarifications({ items, mentions }: { items: Workspace["clarifications"]; mentions: string[] }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="clarifications-title">
      <h2 id="clarifications-title" className="flex items-center gap-2 text-base font-semibold">
        <Pin className="size-4 text-muted" aria-hidden /> Clarifications
      </h2>
      <p className="-mt-1 text-[13px] text-muted">Pinned by the creator from the discussion. These are part of the requirements.</p>
      <ol className="flex flex-col gap-3">
        {items.map((c) => (
          <li key={c.comment.id} className="rounded-md border border-accent-border bg-accent-surface/40 p-4">
            <Markdown mentions={mentions}>{c.comment.body}</Markdown>
            <p className="mt-2 text-xs text-muted">
              From {c.comment.author.profile?.displayName ?? c.comment.author.username} · pinned {formatDate(c.createdAt)} · revision {c.revision} ·{" "}
              <Link href={`?tab=discussion#comment-${c.comment.id}`} className="underline underline-offset-2">in discussion</Link>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Who is working on the problem (v1 §8.3). Plans are visible to the creator only (D.4). */
export function ParticipantList({ working, isCreator }: { working: Workspace["working"]; isCreator: boolean }) {
  if (working.length === 0) return null;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="participants-title">
      <h2 id="participants-title" className="text-base font-semibold">Working on it</h2>
      <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
        {working.map((w) => {
          const name = w.user.profile?.displayName ?? w.user.username;
          return (
            <li key={w.userId} className="flex flex-col gap-1 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Avatar name={name} src={avatarUrl(w.user.profile?.avatarKey)} size="sm" />
                <Link href={`/u/${w.user.username}`} className="font-medium hover:underline">{name}</Link>
                {w.startedAt && <span className="text-[13px] text-muted">since {formatDate(w.startedAt)}</span>}
                {w.etaAt && (
                  <span className="inline-flex items-center gap-1 text-[13px] text-muted">
                    <CalendarClock className="size-3.5" aria-hidden /> ETA {formatDate(w.etaAt)}
                  </span>
                )}
              </div>
              {isCreator && w.planNote && <p className="pl-8 text-[13px] whitespace-pre-wrap text-muted">Plan: {w.planNote}</p>}
            </li>
          );
        })}
      </ul>
      {isCreator && <p className="text-xs text-subtle">Plans are visible only to you.</p>}
    </section>
  );
}

/** Activity timeline (v1 §8.7), newest first. */
export function ActivityTimeline({ items }: { items: Workspace["activities"] }) {
  const now = new Date();
  if (items.length === 0) return <p className="py-10 text-center text-sm text-muted">No activity yet.</p>;
  return (
    <ol className="flex flex-col pt-6" aria-label="Activity">
      {items.map((a, i) => {
        const name = a.actor ? (a.actor.profile?.displayName ?? a.actor.username) : "Techsoul";
        return (
          <li key={a.id} className="relative flex gap-3 pb-5">
            {i < items.length - 1 && <span aria-hidden className="absolute top-7 left-3 h-[calc(100%-1.75rem)] w-px bg-border" />}
            {a.actor ? (
              <Avatar name={name} src={avatarUrl(a.actor.profile?.avatarKey)} size="sm" />
            ) : (
              <span className="flex size-6 items-center justify-center rounded-full bg-surface"><History className="size-3.5 text-muted" aria-hidden /></span>
            )}
            <div className="flex min-w-0 flex-col">
              <p className="text-sm">
                {a.actor ? <Link href={`/u/${a.actor.username}`} className="font-medium hover:underline">{name}</Link> : <span className="font-medium">{name}</span>}{" "}
                {describeActivity(a.type as ProblemActivityType, a.data as Parameters<typeof describeActivity>[1])}
              </p>
              <time dateTime={a.createdAt.toISOString()} className="text-xs text-muted" title={a.createdAt.toISOString()}>
                {age(a.createdAt, now)}
              </time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
