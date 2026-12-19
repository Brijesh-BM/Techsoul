import { Download, ExternalLink, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/components/problems/problem-overview";
import { Markdown } from "@/components/problems/markdown";
import { Badge } from "@/components/ui/badge";
import { SolutionStatusBadge } from "@/components/ui/status-badge";
import type { CriterionResult } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { formatBytes, mayExecuteCode } from "@/modules/files/validation";
import { AI_DISCLOSURE, FAMILY_LABELS, RESULT_LABELS } from "@/modules/solutions/rules";
import { readSnapshot, type GithubSnapshot } from "@/modules/github/rules";
import type { SolutionDetail } from "@/modules/solutions/service";

type Version = SolutionDetail["versions"][number];

const resultTone: Record<CriterionResult, string> = {
  MET: "text-success",
  PARTIAL: "text-warning",
  NOT_MET: "text-danger",
};

/** Safe fenced code block for a snippet, whatever backticks it contains. */
function fence(code: string, language: string | null) {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((m) => m[0].length));
  const f = "`".repeat(longest + 1);
  return `${f}${language ?? ""}\n${code}\n${f}`;
}

/** The content of one solution version (v1 §9.2): explanation, instructions, artifacts, self-check, disclosure, license. */
export function VersionContent({ version }: { version: Version }) {
  const deliverables = version.artifacts.filter((a) => !a.isEvidence);
  const evidence = version.artifacts.filter((a) => a.isEvidence);
  const selfCheck = version.assessments.filter((a) => a.by === "SOLVER");

  return (
    <div className="flex flex-col gap-8">
      {version.changeNote && version.number > 1 && (
        <section className="rounded-md bg-surface px-4 py-3 text-sm">
          <p className="text-[13px] font-medium text-muted">What changed in version {version.number}</p>
          <p className="mt-1 whitespace-pre-wrap">{version.changeNote}</p>
        </section>
      )}
      <Block title="Explanation and approach">
        {version.explanation ? <Markdown>{version.explanation}</Markdown> : <Empty />}
      </Block>
      {version.instructions && (
        <Block title="Run / reproduction instructions">
          <Markdown>{version.instructions}</Markdown>
        </Block>
      )}
      <Block title="Artifacts">
        <Artifacts items={deliverables} empty="No deliverables — this solution is an explanation." />
      </Block>
      <Block title="Evidence">
        {evidence.length > 0 ? (
          <Artifacts items={evidence} />
        ) : version.noEvidenceReason ? (
          <p className="text-sm"><span className="text-muted">No evidence possible: </span>{version.noEvidenceReason}</p>
        ) : (
          <p className="text-sm text-muted">No evidence attached.</p>
        )}
      </Block>
      <Block title="Self-check against the acceptance criteria">
        <Assessments rows={selfCheck} evidence={evidence} />
      </Block>
      <div className="grid gap-4 text-sm sm:grid-cols-2">
        <div className="rounded-md border border-border p-4">
          <p className="text-[13px] text-muted">AI use</p>
          <p className="mt-1 font-medium">{version.aiDisclosure ? AI_DISCLOSURE[version.aiDisclosure].label : "Not disclosed"}</p>
        </div>
        <div className="rounded-md border border-border p-4">
          <p className="text-[13px] text-muted">License granted on acceptance</p>
          <p className="mt-1 font-medium">{version.license?.name ?? "Not chosen"}</p>
          {version.license && <p className="mt-1 text-[13px] text-muted">{version.license.summary}</p>}
        </div>
      </div>
      {version.submittedAt && (
        <p className="text-xs text-muted">
          Version {version.number} submitted {formatDate(version.submittedAt)} {version.submittedAt.toISOString().slice(11, 16)} UTC · against
          requirement revision {version.problemRevision} · terms {version.termsVersion}
        </p>
      )}
    </div>
  );
}

function Artifacts({ items, empty }: { items: Version["artifacts"]; empty?: string }) {
  if (items.length === 0) return <p className="text-sm text-muted">{empty ?? "None."}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {items.map((a) => (
        <li key={a.id} className="flex flex-col gap-2 rounded-md border border-border px-3 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">{a.label}</span>
              <span className="truncate text-xs text-muted">
                {FAMILY_LABELS[a.family]}
                {a.file ? ` · ${a.file.originalName} · ${formatBytes(a.file.size)}` : a.url ? ` · ${new URL(a.url).hostname}` : a.language ? ` · ${a.language}` : ""}
              </span>
            </div>
            {a.file && a.file.scanStatus !== "FLAGGED" && (
              <a href={`/api/files/${a.file.id}`} rel="nofollow" className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:underline">
                <Download className="size-3.5" aria-hidden /> Download
              </a>
            )}
            {a.url && (
              <a href={a.url} target="_blank" rel="nofollow noopener noreferrer ugc" className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:underline">
                <ExternalLink className="size-3.5" aria-hidden /> Open
              </a>
            )}
          </div>
          {a.commitSha && a.url && <GithubState sha={a.commitSha} snapshot={readSnapshot(a.githubSnapshot)} />}
          {a.file && mayExecuteCode(a.file.extension) && (
            <span className="flex items-center gap-1 text-xs text-warning">
              <TriangleAlert className="size-3" aria-hidden /> Pickle-based file: it may execute code when loaded. Open only in a sandbox.
            </span>
          )}
          {a.snippet && <Markdown>{fence(a.snippet, a.language)}</Markdown>}
        </li>
      ))}
    </ul>
  );
}

/** What GitHub showed when the link was added. A pointer for reviewers, not a verification. */
function GithubState({ sha, snapshot }: { sha: string; snapshot: GithubSnapshot | null }) {
  const c = snapshot?.checks;
  const total = c ? c.passed + c.failed + c.pending : 0;
  return (
    <div className="flex flex-col gap-1 text-xs text-muted">
      <span>
        Commit <code className="font-mono">{sha.slice(0, 10)}</code> when added
        {total === 0 ? " · no automatic checks seen" : ` · GitHub checks: ${c!.passed} passed, ${c!.failed} failed, ${c!.pending} pending`}
      </span>
      {snapshot && snapshot.sensitiveFiles.length > 0 && (
        <span className="flex items-start gap-1 text-warning">
          <TriangleAlert className="mt-0.5 size-3 shrink-0" aria-hidden />
          <span>This change also edits tests or CI, so passing checks prove less: {snapshot.sensitiveFiles.join(", ")}</span>
        </span>
      )}
      {snapshot?.filesTruncated && <span>Only part of the changed files could be read.</span>}
    </div>
  );
}

/** Criteria table: self-check (solver) or scorecard (creator). */
export function Assessments({
  rows,
  evidence,
}: {
  rows: { criterionIndex: number; criterionId?: string | null; criterionText: string; required?: boolean; result: CriterionResult; note: string | null }[];
  /** When given, each row also says which evidence was offered for it. */
  evidence?: { label: string; criterionIds: string[] }[];
}) {
  if (rows.length === 0) return <p className="text-sm text-muted">Not filled in.</p>;
  return (
    <ol className="flex flex-col divide-y divide-border rounded-md border border-border">
      {rows.map((r) => (
        <li key={r.criterionIndex} className="flex flex-col gap-1 px-3 py-2.5 sm:flex-row sm:gap-4">
          <span className="flex-1 text-sm">
            <span className="mr-2 font-mono text-xs text-muted">{r.criterionIndex + 1}.</span>
            {r.criterionText}
            {r.required === false && <span className="ml-2 text-xs text-muted">(optional)</span>}
            {evidence && <span className="mt-0.5 block text-xs text-muted">{evidenceFor(evidence, r.criterionId)}</span>}
          </span>
          <span className="flex flex-col sm:w-56 sm:items-end">
            <span className={cn("text-sm font-medium", resultTone[r.result])}>{RESULT_LABELS[r.result]}</span>
            {r.note && <span className="text-[13px] text-muted sm:text-right">{r.note}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function evidenceFor(evidence: { label: string; criterionIds: string[] }[], criterionId: string | null | undefined) {
  const labels = criterionId ? evidence.filter((a) => a.criterionIds.includes(criterionId)).map((a) => a.label) : [];
  return labels.length ? `Evidence: ${labels.join(", ")}` : "No evidence linked to this criterion.";
}

/** Status history (Blueprint E.2): every transition, never overwritten. */
export function StatusHistory({ events }: { events: SolutionDetail["events"] }) {
  return (
    <ol className="flex flex-col gap-2 text-[13px]" aria-label="Status history">
      {events.map((e) => (
        <li key={e.id} className="flex flex-wrap items-center gap-2">
          <SolutionStatusBadge status={e.to} />
          <span className="text-muted">
            {formatDate(e.createdAt)}
            {e.actor && <> · {e.actor.profile?.displayName ?? e.actor.username}</>}
          </span>
          {e.note && <span className="w-full pl-1 whitespace-pre-wrap text-muted sm:w-auto">“{e.note}”</span>}
        </li>
      ))}
    </ol>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Empty() {
  return <span className="text-sm text-subtle">Not provided.</span>;
}

export function SealedNote({ isPublished }: { isPublished: boolean }) {
  return isPublished ? (
    <Badge tone="accent">Published by the solver</Badge>
  ) : (
    <span className="text-xs text-muted">
      Sealed: visible only to the solver and the problem creator.{" "}
      <Link href="/terms" className="underline underline-offset-2">Why?</Link>
    </span>
  );
}
