import { SectionTitle } from "@/components/ui/page-header";
import { Download, ExternalLink, ShieldCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, Tag } from "@/components/ui/badge";
import { ProblemStatusBadge } from "@/components/ui/status-badge";
import { TaxonomyIcon } from "@/components/ui/taxonomy-icon";
import { codename } from "@/lib/codename";
import { formatBytes, mayExecuteCode } from "@/modules/files/validation";
import { DIFFICULTY_LABELS, EFFORT_LABELS, HELP_LEVELS, RESOURCE_KIND_LABELS } from "@/modules/problems/constants";
import type { ProblemView } from "@/modules/problems/queries";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import { Markdown } from "./markdown";
import { TrackRecordChip } from "@/components/discovery/track-record-chip";
import type { TrackRecord } from "@/modules/discovery/track-record";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const formatDate = (d: Date) => dateFmt.format(d);

/**
 * The Overview of a problem (v1 §8.2), exactly as solvers see it. Also used as the
 * step-5 preview, so the creator reviews the real thing (Blueprint D.2).
 */
export function ProblemOverview({
  problem,
  canDownload,
  trackRecord,
  afterCriteria,
  hideHeader,
}: {
  /** The problem page shows the header above its tabs, so the overview leaves it out. */
  hideHeader?: boolean;
  problem: ProblemView;
  canDownload: boolean;
  /** Rendered after the acceptance criteria — pinned clarifications (Blueprint D.4). */
  afterCriteria?: ReactNode;
  /** Creator track record (Blueprint C2); omitted in the creator's own preview. */
  trackRecord?: TrackRecord;
}) {
  const data = (problem.templateData ?? {}) as Record<string, unknown>;
  const details = problem.templateFields
    .map((f) => ({ field: f, value: data[f.key] }))
    .filter(({ value }) => (Array.isArray(value) ? value.length > 0 : typeof value === "string" && value.trim() !== ""));

  return (
    <article className={hideHeader ? "flex flex-col gap-8 [&>section:first-child]:border-t-0 [&>section:first-child]:pt-0" : "flex flex-col gap-8"}>
      {!hideHeader && (
        <div className="flex flex-col gap-4">
          <ProblemHeader problem={problem} />
          <ProblemFacts problem={problem} layout="row" />
          <PostedBy problem={problem} trackRecord={trackRecord} />
        </div>
      )}

      <Section title="The problem">
        {problem.description ? <Markdown>{problem.description}</Markdown> : <Empty />}
      </Section>

      {/* A quick problem has no separate behavior fields unless the creator added them. */}
      {(!problem.isQuick || problem.currentBehavior || problem.expectedBehavior) && (
        <div className="grid gap-4 md:grid-cols-2">
          <Box title={problem.isQuick ? "Error message or log" : "What is currently happening"}>{problem.currentBehavior || <Empty />}</Box>
          <Box title="What should happen instead">{problem.expectedBehavior || <Empty />}</Box>
        </div>
      )}

      <Section title="Already tried">
        <Prose>{problem.attempted || <Empty />}</Prose>
      </Section>

      {problem.constraints && (
        <Section title="Constraints">
          <Prose>{problem.constraints}</Prose>
        </Section>
      )}

      {details.length > 0 && (
        <Section title={`${problem.domain.name} details`}>
          <dl className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {details.map(({ field, value }) => (
              <div key={field.key} className={field.type === "textarea" ? "md:col-span-2" : undefined}>
                <dt className="text-[13px] text-muted">{field.label}</dt>
                <dd className="mt-0.5 text-sm">
                  {Array.isArray(value) ? (
                    value.join(", ")
                  ) : field.type === "url" ? (
                    <a href={String(value)} target="_blank" rel="nofollow noopener noreferrer ugc" className="break-all underline underline-offset-2 hover:text-accent">{String(value)}</a>
                  ) : field.type === "textarea" ? (
                    <Prose mono>{String(value)}</Prose>
                  ) : (
                    String(value)
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {problem.authorizationStatement && (
        <Section title="Authorization and scope">
          <div className="flex gap-3 rounded-md border border-border p-4">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
            <Prose>{problem.authorizationStatement}</Prose>
          </div>
        </Section>
      )}

      <Section title="Expected outcome">
        <Prose>{problem.expectedOutcome || <Empty />}</Prose>
      </Section>

      <Section title="Acceptance criteria">
        {problem.criteria.length ? (
          <ol className="flex flex-col gap-2">
            {problem.criteria.map((c, i) => (
              <li key={c.id} className="flex gap-3 text-sm">
                <span className="w-5 shrink-0 text-right font-mono text-xs leading-5 text-muted">{i + 1}.</span>
                <span className="leading-5">
                  {c.text}
                  {!c.required && <span className="ml-2 text-xs text-muted">(optional)</span>}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <Empty />
        )}
      </Section>

      {afterCriteria}

      <Section title="Resources">
        <ResourceList resources={problem.resources} canDownload={canDownload} />
      </Section>
    </article>
  );
}

/** What the problem is: status, area, title, summary and technologies. */
export function ProblemHeader({ problem }: { problem: ProblemView }) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
        {problem.id && (
          <span className="border border-border px-2 py-0.5 font-mono text-[11px] tracking-[0.14em]" title="Problem codename">
            {codename(problem.id)}
          </span>
        )}
        <ProblemStatusBadge status={problem.status} />
        <span className="inline-flex items-center gap-1.5">
          <TaxonomyIcon name={problem.category.icon} className="size-3.5" /> {problem.category.name}
        </span>
        <span aria-hidden>·</span>
        <span className="inline-flex items-center gap-1.5">
          <TaxonomyIcon name={problem.domain.icon} className="size-3.5" /> {problem.domain.name}
        </span>
        {problem.domain.launchStatus === "EARLY_ACCESS" && <Badge tone="outline">Early access</Badge>}
      </div>
      <h1 className="text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
        <ViewTransition name={`problem-title-${problem.id}`} share="morph" default="none">
          <span>{problem.title || "Untitled problem"}</span>
        </ViewTransition>
      </h1>
      {problem.summary && <p className="max-w-3xl text-[15px] leading-relaxed text-muted">{problem.summary}</p>}
      {problem.technologies.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">
          {problem.technologies.map(({ technology }) => (
            <li key={technology.id}><Tag>{technology.name}</Tag></li>
          ))}
        </ul>
      )}
    </header>
  );
}

/** What a solver weighs before starting. A column beside the problem, or a row in the preview. */
export function ProblemFacts({ problem, layout }: { problem: ProblemView; layout: "row" | "column" }) {
  // Optional criteria don't decide whether it is solved.
  const required = problem.criteria.filter((c) => c.required).length;
  const facts: [string, ReactNode][] = [
    ["Effort", problem.estimatedEffort && EFFORT_LABELS[problem.estimatedEffort]],
    ["Difficulty", problem.difficulty && DIFFICULTY_LABELS[problem.difficulty]],
    ["Help needed", problem.helpLevel && HELP_LEVELS[problem.helpLevel].label],
    ["Solved when", required > 0 && `${required} ${required === 1 ? "criterion is" : "criteria are"} met`],
    ["Materials", problem.resources.length > 0 ? "Files or links attached" : "None attached"],
    ["Creator reviews within", problem.reviewWithinDays && `${problem.reviewWithinDays} days`],
    ["Accepting solutions until", problem.deadlineAt && formatDate(problem.deadlineAt)],
  ];
  return (
    <dl className={layout === "column" ? "flex flex-col divide-y divide-border text-[13px]" : "flex flex-wrap gap-x-6 gap-y-2 text-[13px]"}>
      {facts
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label} className={layout === "column" ? "flex justify-between gap-4 py-2" : "flex gap-1.5"}>
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

export function PostedBy({ problem, trackRecord }: { problem: ProblemView; trackRecord?: TrackRecord }) {
  const name = problem.creator.profile?.displayName ?? problem.creator.username;
  return (
    <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-muted">
      <Avatar name={name} src={avatarUrl(problem.creator.profile?.avatarKey)} size="sm" />
      <span>
        Posted by{" "}
        <Link href={`/u/${problem.creator.username}`} className="font-medium text-foreground hover:underline">{name}</Link>
        {problem.publishedAt && <> · {formatDate(problem.publishedAt)}</>}
        {problem.currentRevision > 1 && <> · updated (revision {problem.currentRevision})</>}
      </span>
      {trackRecord && <TrackRecordChip record={trackRecord} />}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-border pt-5">
      <SectionTitle>{title}</SectionTitle>
      {children}
    </section>
  );
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-md border border-border p-4">
      <h2 className="font-mono text-[11px] tracking-[0.08em] text-subtle uppercase">{title}</h2>
      <Prose>{children}</Prose>
    </section>
  );
}

function Prose({ children, mono }: { children: ReactNode; mono?: boolean }) {
  return <div className={mono ? "font-mono text-[13px] leading-relaxed whitespace-pre-wrap" : "text-sm leading-relaxed whitespace-pre-wrap"}>{children}</div>;
}

function Empty() {
  return <span className="text-sm text-subtle">Not provided yet.</span>;
}

/**
 * Creator-supplied resources (v1 §8.6), clearly separate from solver deliverables. File downloads
 * require a verified account and go through an authorization check (Blueprint E.6, E.9).
 */
export function ResourceList({ resources, canDownload }: { resources: ProblemView["resources"]; canDownload: boolean }) {
  return (
    <>
      {resources.length ? (
        <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
          {resources.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{r.label}</span>
                <span className="truncate text-xs text-muted">
                  {RESOURCE_KIND_LABELS[r.kind]}
                  {r.file ? ` · ${r.file.originalName} · ${formatBytes(r.file.size)}` : r.url ? ` · ${new URL(r.url).hostname}` : ""}
                </span>
                {r.file && mayExecuteCode(r.file.extension) && (
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-warning">
                    <TriangleAlert className="size-3" aria-hidden /> Pickle-based file: it may execute code when loaded. Open only in a sandbox.
                  </span>
                )}
              </div>
              {r.file ? (
                canDownload && r.file.scanStatus !== "FLAGGED" ? (
                  <a href={`/api/files/${r.file.id}`} className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:underline" rel="nofollow">
                    <Download className="size-3.5" aria-hidden /> Download
                  </a>
                ) : null
              ) : r.url ? (
                <a href={r.url} target="_blank" rel="nofollow noopener noreferrer ugc" className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:underline">
                  <ExternalLink className="size-3.5" aria-hidden /> Open
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">No resources attached.</p>
      )}
      {!canDownload && resources.some((r) => r.file) && (
        <p className="mt-2 text-[13px] text-muted">Downloading files requires a signed-in account with a verified email.</p>
      )}
    </>
  );
}
