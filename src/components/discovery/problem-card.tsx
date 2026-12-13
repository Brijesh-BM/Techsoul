import { CheckCircle2, MessageSquare, Users } from "lucide-react";
import Link from "next/link";
import { ViewTransition } from "react";
import { Spotlight } from "@/components/motion/spotlight";
import { Avatar } from "@/components/ui/avatar";
import { Badge, Tag } from "@/components/ui/badge";
import { ProblemStatusBadge } from "@/components/ui/status-badge";
import { TaxonomyIcon } from "@/components/ui/taxonomy-icon";
import { codename } from "@/lib/codename";
import type { ProblemCardData } from "@/modules/discovery/search";
import { DIFFICULTY_LABELS, EFFORT_LABELS, HELP_LEVELS } from "@/modules/problems/constants";
import { avatarUrl } from "@/modules/profiles/avatar-url";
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

/** Compact, consistent problem card (v1 §7.1, Blueprint D.3). */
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
  const name = problem.creator.profile?.displayName ?? problem.creator.username;

  return (
    <Spotlight className="group/card rounded-xl">
    <article className="relative flex flex-col gap-3 rounded-xl border border-border bg-white/85 p-4 backdrop-blur-sm transition-[border-color,box-shadow] duration-300 group-hover/card:border-border-strong sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span
              className="rounded border border-border bg-surface px-1.5 py-px font-mono text-[10.5px] tracking-wider text-foreground/70 transition-colors group-hover/card:border-accent/40 group-hover/card:text-accent"
              title="Problem codename"
            >
              {codename(problem.id)}
            </span>
            <ProblemStatusBadge status={problem.status} />
            <span className="inline-flex items-center gap-1">
              <TaxonomyIcon name={problem.domain.icon} className="size-3.5" /> {problem.domain.name}
            </span>
            <span aria-hidden>·</span>
            <span>{problem.category.name}</span>
            {problem.solutionCount === 0 && (problem.status === "OPEN" || problem.status === "IN_PROGRESS") && (
              <Badge tone="accent">Needs a first solution</Badge>
            )}
            {problem.awaitingResponse && <Badge tone="warning">Awaiting creator response</Badge>}
          </div>
          <h3 className="text-[15px] leading-snug font-semibold text-balance">
            <Link href={`/problems/${problem.id}`} className="decoration-accent/60 underline-offset-4 hover:underline">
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
        <BookmarkButton problemId={problem.id} initial={problem.bookmarked} signedIn={signedIn} returnTo={returnTo} />
      </div>

      {problem.technologies.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">
          {problem.technologies.map(({ technology }) => (
            <li key={technology.slug}><Tag>{technology.name}</Tag></li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
        {problem.difficulty && <span>{DIFFICULTY_LABELS[problem.difficulty]}</span>}
        {problem.estimatedEffort && <span>{EFFORT_LABELS[problem.estimatedEffort]}</span>}
        {problem.helpLevel && <span>{HELP_LEVELS[problem.helpLevel].label}</span>}
        <span className="inline-flex items-center gap-1" title="Participants">
          <Users className="size-3.5" aria-hidden /> {problem.participantCount}
          <span className="sr-only">participants</span>
        </span>
        <span className="inline-flex items-center gap-1" title="Solutions">
          <CheckCircle2 className="size-3.5" aria-hidden /> {problem.solutionCount}
          <span className="sr-only">solutions</span>
        </span>
        <span className="inline-flex items-center gap-1" title="Comments">
          <MessageSquare className="size-3.5" aria-hidden /> {problem.commentCount}
          <span className="sr-only">comments</span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs text-muted">
        <Avatar name={name} src={avatarUrl(problem.creator.profile?.avatarKey)} size="sm" />
        <Link href={`/u/${problem.creator.username}`} className="font-medium text-foreground hover:underline">
          {name}
        </Link>
        <TrackRecordChip record={problem.trackRecord} />
        <span aria-hidden>·</span>
        <time dateTime={problem.publishedAt?.toISOString()}>{age(problem.publishedAt, now)}</time>
      </div>
    </article>
    </Spotlight>
  );
}
