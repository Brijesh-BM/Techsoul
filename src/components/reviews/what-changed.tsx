import { formatDate } from "@/components/problems/problem-overview";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { artifactChanges, DECISION_LABELS, lineDiff } from "@/modules/reviews/rules";
import { RESULT_LABELS } from "@/modules/solutions/rules";
import type { SolutionDetail } from "@/modules/solutions/service";

type Version = SolutionDetail["versions"][number];

function Diff({ before, after }: { before: string; after: string }) {
  const lines = lineDiff(before, after);
  if (lines.every((l) => l.type === "same")) return <p className="text-[13px] text-muted">No changes.</p>;
  return (
    <pre className="overflow-x-auto rounded-md border border-border font-mono text-[12px] leading-relaxed">
      {lines.map((l, i) => (
        <div
          key={i}
          className={cn("px-3 whitespace-pre-wrap", l.type === "add" && "bg-accent-surface text-success", l.type === "del" && "bg-danger-surface text-danger line-through decoration-danger/40")}
        >
          <span aria-hidden className="mr-2 select-none">{l.type === "add" ? "+" : l.type === "del" ? "−" : " "}</span>
          <span className="sr-only">{l.type === "add" ? "Added: " : l.type === "del" ? "Removed: " : ""}</span>
          {l.text || " "}
        </div>
      ))}
    </pre>
  );
}

/** "What changed" between a version and the previous one (Blueprint D.7). */
export function WhatChanged({ current, previous }: { current: Version; previous: Version }) {
  const { added, removed } = artifactChanges(previous.artifacts, current.artifacts);
  const prevScore = new Map(previous.assessments.filter((a) => a.by === "CREATOR").map((a) => [a.criterionId ?? a.criterionText, a.result]));
  const scoreChanges = current.assessments
    .filter((a) => a.by === "CREATOR" && prevScore.has(a.criterionId ?? a.criterionText) && prevScore.get(a.criterionId ?? a.criterionText) !== a.result)
    .map((a) => ({ text: a.criterionText, from: prevScore.get(a.criterionId ?? a.criterionText)!, to: a.result }));

  return (
    <section className="flex flex-col gap-4" aria-labelledby="what-changed">
      <h2 id="what-changed" className="text-base font-semibold">What changed since version {previous.number}</h2>
      <div className="flex flex-col gap-2">
        <h3 className="text-[13px] font-medium text-muted">Explanation</h3>
        <Diff before={previous.explanation} after={current.explanation} />
      </div>
      {(previous.instructions || current.instructions) && (
        <div className="flex flex-col gap-2">
          <h3 className="text-[13px] font-medium text-muted">Instructions</h3>
          <Diff before={previous.instructions ?? ""} after={current.instructions ?? ""} />
        </div>
      )}
      <div className="flex flex-col gap-1 text-sm">
        <h3 className="text-[13px] font-medium text-muted">Artifacts</h3>
        {added.length === 0 && removed.length === 0 && <p className="text-[13px] text-muted">Unchanged.</p>}
        {added.map((a) => <p key={`a${a.id}`}><Badge tone="accent">Added</Badge> {a.label}</p>)}
        {removed.map((a) => <p key={`r${a.id}`}><Badge tone="danger">Removed</Badge> {a.label}</p>)}
      </div>
      {scoreChanges.length > 0 && (
        <div className="flex flex-col gap-1 text-sm">
          <h3 className="text-[13px] font-medium text-muted">Scorecard</h3>
          {scoreChanges.map((c, i) => (
            <p key={i}>{c.text}: {RESULT_LABELS[c.from]} → <strong className="font-medium">{RESULT_LABELS[c.to]}</strong></p>
          ))}
        </div>
      )}
    </section>
  );
}

/** Review decisions with feedback and, on acceptance, the frozen license grant (D.8). */
export function ReviewHistory({ reviews }: { reviews: SolutionDetail["reviews"] }) {
  if (reviews.length === 0) return null;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="text-base font-semibold">Reviews</h2>
      <ol className="flex flex-col gap-3">
        {reviews.map((r) => {
          const grant = r.licenseSnapshot as { name?: string; grantedAt?: string } | null;
          return (
            <li key={r.id} className="flex flex-col gap-1 rounded-md border border-border p-3 text-sm">
              <p className="flex flex-wrap items-center gap-2">
                <Badge tone={r.decision === "ACCEPT" ? "accent" : r.decision === "REJECT" ? "danger" : "warning"}>{DECISION_LABELS[r.decision]}</Badge>
                <span className="text-[13px] text-muted">Version {r.version.number} · {formatDate(r.createdAt)}</span>
              </p>
              {r.feedback && <p className="whitespace-pre-wrap">{r.feedback}</p>}
              {grant?.name && <p className="text-[13px] text-muted">License granted to the creator: {grant.name} (recorded {grant.grantedAt?.slice(0, 10)}).</p>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
