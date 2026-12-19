import Link from "next/link";
import { ViewTransition } from "react";
import { CardGlowLayer } from "@/components/motion/card-glow";
import { Badge, Tag } from "@/components/ui/badge";
import { ProblemStatusBadge } from "@/components/ui/status-badge";
import { TaxonomyIcon } from "@/components/ui/taxonomy-icon";
import { codename } from "@/lib/codename";
import type { ProblemCardData } from "@/modules/discovery/search";
import { DIFFICULTY_LABELS, EFFORT_LABELS, HELP_LEVELS } from "@/modules/problems/constants";
import { BookmarkButton } from "./bookmark-button";
import { TrackRecordChip } from "./track-record-chip";

/** Relative age, e.g. "3 days ago". `now` is passed in so server output is deterministic per request. */
export function age(date: Date | null, now: Date): string {
  if (!date) return "";
  const minutes = Math.max(0, Math.round((now.getTime() - date.getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"} ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} ${months === 1 ? "month" : "months"} ago`;
  const years = Math.round(days / 365);
  return `${years} ${years === 1 ? "year" : "years"} ago`;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * A problem in a list (v1 §7.1, Blueprint D.3), answering in reading order: what is it, can I do it
 * (technologies, effort, what "solved" means), and is it worth it (materials, the creator's review
 * record, how crowded it already is).
 */
export function ProblemCard({
  problem,
  signedIn,
  returnTo,
  now,
  morph = true,
}: {
  problem: ProblemCardData;
  signedIn: boolean;
  returnTo: string;
  now: Date;
  /** Morph the title into the problem page heading on navigation. Turn off where a card may appear twice. */
  morph?: boolean;
}) {
  const criteria = problem._count.criteria;
  const unsolved = problem.solutionCount === 0 && (problem.status === "OPEN" || problem.status === "IN_PROGRESS");
  const facts = [
    problem.estimatedEffort && EFFORT_LABELS[problem.estimatedEffort],
    problem.difficulty && DIFFICULTY_LABELS[problem.difficulty],
    criteria > 0 && plural(criteria, "criterion", "criteria"),
    problem.helpLevel && HELP_LEVELS[problem.helpLevel].label,
  ].filter(Boolean);

  return (
    <article className="card-glow group/card @container flex h-full flex-col gap-3 border border-border bg-panel p-4 before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:bg-accent before:opacity-0 before:transition-opacity before:duration-200 hover:border-foreground hover:before:opacity-100 sm:p-5">
      <CardGlowLayer />
      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <ProblemStatusBadge status={problem.status} />
          <span className="inline-flex min-w-0 items-center gap-1">
            <TaxonomyIcon name={problem.domain.icon} className="size-3.5 shrink-0" />
            <span className="truncate">{problem.domain.name}</span>
          </span>
          <span aria-hidden className="hidden @lg:inline">·</span>
          <span className="hidden shrink-0 @lg:inline">{problem.category.name}</span>
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-1.5 pl-2">
          <span className="font-mono text-[10.5px] tracking-wider whitespace-nowrap text-subtle" title="Problem codename">{codename(problem.id)}</span>
          <BookmarkButton problemId={problem.id} initial={problem.bookmarked} signedIn={signedIn} returnTo={returnTo} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <h3 className="text-[17px] leading-snug font-semibold tracking-[-0.015em] text-balance">
          <Link href={`/problems/${problem.id}`} className="underline-offset-4 after:absolute after:inset-0 after:content-[''] group-hover/card:underline">
            {morph ? (
              <ViewTransition name={`problem-title-${problem.id}`} share="morph" default="none">
                <span>{problem.title}</span>
              </ViewTransition>
            ) : (
              problem.title
            )}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted">{problem.summary}</p>
      </div>

      {problem.technologies.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">
          {problem.technologies.map(({ technology }) => (
            <li key={technology.slug}><Tag>{technology.name}</Tag></li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex flex-col gap-2.5 pt-1">
        {facts.length > 0 && (
          <p className="border-t border-border/70 pt-2.5 font-mono text-[11px] tracking-[0.04em] text-muted uppercase">
            {facts.join(" · ")}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5 empty:hidden">
          {unsolved && <Badge tone="accent">Needs a first solution</Badge>}
          {problem._count.resources > 0 && <Badge tone="outline">Materials attached</Badge>}
          {problem.reviewWithinDays && <Badge tone="outline">Reviews in {problem.reviewWithinDays} days</Badge>}
          {problem.awaitingResponse && <Badge tone="warning">Awaiting creator response</Badge>}
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border pt-2.5 text-xs text-muted">
          <Link href={`/u/${problem.creator.username}`} className="font-medium text-foreground hover:underline">
            {problem.creator.profile?.displayName ?? problem.creator.username}
          </Link>
          <TrackRecordChip record={problem.trackRecord} />
          <time dateTime={problem.publishedAt?.toISOString()}>{age(problem.publishedAt, now)}</time>
          <span className="ml-auto tabular-nums">
            {plural(problem.participantCount, "person", "people")} · {plural(problem.solutionCount, "solution")}
            {problem.commentCount > 0 && <> · {plural(problem.commentCount, "comment")}</>}
          </span>
        </div>
      </div>
    </article>
  );
}
