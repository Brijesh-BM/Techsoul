import type { Metadata } from "next";
import { FileCheck2 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Reveal } from "@/components/motion/reveal";
import { formatDate } from "@/components/problems/problem-overview";
import { LifecycleTrack } from "@/components/solutions/lifecycle-track";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { SolutionStatusBadge, type SolutionStatus } from "@/components/ui/status-badge";
import { codename } from "@/lib/codename";
import { requireUser } from "@/modules/auth/dal";
import { listMySolutions } from "@/modules/solutions/queries";

export const metadata: Metadata = { title: "My Solutions" };

export default function MySolutionsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Workspace" title="My Solutions" description="Solutions you are drafting or have submitted, and where each one stands." />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List />
      </Suspense>
    </div>
  );
}

const GROUPS = [
  { title: "Needs your attention", hint: "Your move", statuses: ["DRAFT", "CHANGES_REQUESTED"] },
  { title: "Waiting for review", hint: "The creator’s move", statuses: ["SUBMITTED", "UNDER_REVIEW", "REVISED", "APPEALED"] },
  { title: "Finished", hint: "Decided", statuses: ["ACCEPTED", "REJECTED", "NOT_SELECTED", "WITHDRAWN"] },
] as const;

async function List() {
  const user = await requireUser("/my-solutions");
  const solutions = await listMySolutions(user.id);
  if (solutions.length === 0) {
    return (
      <EmptyState
        icon={FileCheck2}
        title="No solutions yet"
        description="Find a problem that matches your skills, start working, then submit a solution with evidence."
        action={<ButtonLink href="/explore?sort=needs">Find a problem</ButtonLink>}
      />
    );
  }
  return (
    <div className="flex flex-col gap-8">
      {GROUPS.map((g) => {
        const items = solutions.filter((s) => (g.statuses as readonly string[]).includes(s.status));
        if (items.length === 0) return null;
        return (
          <section key={g.title} className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <SectionTitle>{g.title} <span className="font-normal text-muted">({items.length})</span></SectionTitle>
              <span className="font-mono text-[10.5px] tracking-[0.18em] text-subtle uppercase">{g.hint}</span>
            </div>
            <ul className="flex flex-col gap-2">
              {items.map((s, i) => {
                const v = s.versions[0];
                const href = s.status === "DRAFT" || (v && !v.submittedAt) ? `/solutions/${s.id}/edit` : `/solutions/${s.id}`;
                return (
                  <Reveal as="li" key={s.id} delay={Math.min(i, 6) * 50}>
                    <div className="group grid gap-4 rounded-xl border border-border bg-panel/80 p-4 backdrop-blur-sm transition-[border-color,box-shadow] duration-300 hover:border-border-strong hover:shadow-lift lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-center">
                      <div className="flex min-w-0 flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span className="rounded border border-border bg-surface px-1.5 py-px font-mono text-[10.5px] tracking-wider text-foreground/70">{codename(s.problem.id)}</span>
                          <SolutionStatusBadge status={s.status} />
                          {/* One pip per version: the history of revisions at a glance. */}
                          <span className="flex items-center gap-1" title={`Version ${s.currentVersion}`}>
                            {Array.from({ length: Math.min(s.currentVersion, 6) }, (_, n) => (
                              <span key={n} aria-hidden className={`size-1.5 rounded-full ${n === Math.min(s.currentVersion, 6) - 1 ? "bg-foreground" : "bg-border-strong"}`} />
                            ))}
                            <span className="ml-0.5 font-mono text-[10.5px]">v{s.currentVersion}</span>
                          </span>
                        </div>
                        <Link href={href} className="truncate text-[15px] font-medium hover:underline">{v?.title || "Untitled solution"}</Link>
                        <p className="truncate text-[13px] text-muted">
                          For <Link href={`/problems/${s.problem.id}`} className="hover:underline">{s.problem.title}</Link> · updated {formatDate(s.updatedAt)}
                        </p>
                      </div>
                      <LifecycleTrack status={s.status as SolutionStatus} />
                    </div>
                  </Reveal>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
