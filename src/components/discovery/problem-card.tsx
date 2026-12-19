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

const RAIL: Record<string, string> = {
  OPEN: "bg-accent",
  IN_PROGRESS: "bg-foreground",
  UNDER_REVIEW: "bg-foreground/50",
  RESOLVED: "bg-success",
  STALE: "bg-warning",
  CLOSED: "bg-border-strong",
};
const DIFFICULTY_LEVEL: Record<string, number> = { BEGINNER: 1, INTERMEDIATE: 2, ADVANCED: 3, EXPERT: 4 };

/** Days since a date, for "unsolved for N days". */
function daysSince(date: Date | null, now: Date) {
  return date ? Math.max(0, Math.floor((now.getTime() - date.getTime()) / 86_400_000)) : 0;
}

/**
 * The problem dossier card (v1 §7.1, Blueprint D.3): a status rail, the codename, and the facts a
 * solver decides on — how many acceptance criteria define "solved", how hard, how long, and how
 * much signal (people, solutions, discussion) the problem already has.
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
  const name = problem.creator.profile?.displayName ?? problem.creator.username;
  const criteria = problem._count.criteria;
  const level = problem.difficulty ? DIFFICULTY_LEVEL[problem.difficulty] : 0;
  const unsolved = problem.solutionCount === 0 && (problem.status === "OPEN" || problem.status === "IN_PROGRESS");
  const waited = daysSince(problem.publishedAt, now);
  const signal = Math.min(5, Math.ceil(Math.log2(1 + problem.participantCount + problem.solutionCount * 2 + problem.commentCount)));

  return (
    <Spotlight className="group/card h-full rounded-xl">
      <article className="relative flex h-full flex-col gap-3 overflow-hidden rounded-xl border border-border bg-panel/85 p-4 pl-5 backdrop-blur-sm transition-[border-color] duration-300 group-hover/card:border-border-strong sm:p-5 sm:pl-6">
        {/* Status rail */}
        <span aria-hidden className={`absolute inset-y-0 left-0 w-[3px] ${RAIL[problem.status] ?? "bg-border-strong"} transition-[width] duration-300 group-hover/card:w-[5px]`} />

        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
              <span
                className="rounded border border-border bg-surface px-1.5 py-px font-mono text-[10.5px] tracking-wider text-foreground/70 transition-colors group-hover/card:border-accent-border group-hover/card:text-accent"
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
              {unsolved && <Badge tone="accent">Needs a first solution</Badge>}
              {problem._count.resources > 0 && <Badge tone="outline">Materials attached</Badge>}
              {problem.reviewWithinDays && <Badge tone="outline">Reviews in {problem.reviewWithinDays} days</Badge>}
              {problem.awaitingResponse && <Badge tone="warning">Awaiting creator response</Badge>}
            </div>
            <h3 className="text-base leading-snug font-semibold tracking-[-0.01em] text-balance">
              <Link href={`/problems/${problem.id}`} className="decoration-accent/60 underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline">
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
          <div className="relative z-10">
            <BookmarkButton problemId={problem.id} initial={problem.bookmarked} signedIn={signedIn} returnTo={returnTo} />
          </div>
        </div>

        {/* The facts that decide whether to take it on */}
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-xs sm:grid-cols-4">
          <Fact label="Solved when">
            {criteria === 0 ? "See the brief" : <span className="flex items-center gap-1.5">
              <span aria-hidden className="flex gap-0.5">
                {Array.from({ length: Math.min(criteria, 6) }, (_, i) => (
                  <span
                    key={i}
                    className={`size-2 rounded-[2px] border ${problem.status === "RESOLVED" ? "border-success bg-success" : "border-foreground/40 transition-colors duration-300 group-hover/card:border-accent"}`}
                    style={{ transitionDelay: `${i * 50}ms` }}
                  />
                ))}
              </span>
              {criteria} {criteria === 1 ? "criterion" : "criteria"}
            </span>}
          </Fact>
          <Fact label="Difficulty">
            {problem.difficulty ? (
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="flex items-end gap-0.5">
                  {[1, 2, 3, 4].map((n) => (
                    <span key={n} className={`w-1 rounded-sm ${n <= level ? "bg-foreground" : "bg-border-strong"}`} style={{ height: `${4 + n * 2}px` }} />
                  ))}
                </span>
                {DIFFICULTY_LABELS[problem.difficulty]}
              </span>
            ) : (
              "—"
            )}
          </Fact>
          <Fact label="Effort">{problem.estimatedEffort ? EFFORT_LABELS[problem.estimatedEffort] : "—"}</Fact>
          <Fact label={unsolved ? "Unsolved for" : "Help needed"}>
            {unsolved ? `${waited} ${waited === 1 ? "day" : "days"}` : problem.helpLevel ? HELP_LEVELS[problem.helpLevel].label : "—"}
          </Fact>
        </dl>

        {problem.technologies.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">
            {problem.technologies.map(({ technology }) => (
              <li key={technology.slug}><Tag>{technology.name}</Tag></li>
            ))}
          </ul>
        )}

        <div className="relative z-10 mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-3 text-xs text-muted">
          <Avatar name={name} src={avatarUrl(problem.creator.profile?.avatarKey)} size="sm" />
          <Link href={`/u/${problem.creator.username}`} className="font-medium text-foreground hover:underline">
            {name}
          </Link>
          <TrackRecordChip record={problem.trackRecord} />
          <span aria-hidden>·</span>
          <time dateTime={problem.publishedAt?.toISOString()}>{age(problem.publishedAt, now)}</time>
          <span className="ml-auto flex items-center gap-3">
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
            <span className="flex items-end gap-px" title={`Activity signal ${signal} of 5`} aria-hidden>
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={`w-[3px] rounded-[1px] ${n <= signal ? "bg-accent" : "bg-border-strong"}`} style={{ height: `${n * 2 + 2}px` }} />
              ))}
            </span>
          </span>
        </div>
      </article>
    </Spotlight>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 bg-panel px-3 py-2">
      <dt className="font-mono text-[10px] tracking-wider text-subtle uppercase">{label}</dt>
      <dd className="font-medium text-foreground">{children}</dd>
    </div>
  );
}
