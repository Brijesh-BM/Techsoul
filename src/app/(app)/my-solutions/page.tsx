import type { Metadata } from "next";
import { FileCheck2 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate } from "@/components/problems/problem-overview";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { SolutionStatusBadge } from "@/components/ui/status-badge";
import { requireUser } from "@/modules/auth/dal";
import { listMySolutions } from "@/modules/solutions/queries";

export const metadata: Metadata = { title: "My Solutions" };

export default function MySolutionsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="My Solutions" description="Solutions you are drafting or have submitted, and where each one stands." />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List />
      </Suspense>
    </div>
  );
}

const GROUPS = [
  { title: "Needs your attention", statuses: ["DRAFT", "CHANGES_REQUESTED"] },
  { title: "Waiting for review", statuses: ["SUBMITTED", "UNDER_REVIEW", "REVISED", "APPEALED"] },
  { title: "Finished", statuses: ["ACCEPTED", "REJECTED", "NOT_SELECTED", "WITHDRAWN"] },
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
            <SectionTitle>{g.title} <span className="font-normal text-muted">({items.length})</span></SectionTitle>
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
              {items.map((s) => {
                const v = s.versions[0];
                const href = s.status === "DRAFT" || (v && !v.submittedAt) ? `/solutions/${s.id}/edit` : `/solutions/${s.id}`;
                return (
                  <li key={s.id} className="flex flex-col gap-1.5 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <Link href={href} className="truncate text-sm font-medium hover:underline">{v?.title || "Untitled solution"}</Link>
                      <p className="truncate text-[13px] text-muted">
                        For <Link href={`/problems/${s.problem.id}`} className="hover:underline">{s.problem.title}</Link> · version {s.currentVersion} · updated {formatDate(s.updatedAt)}
                      </p>
                    </div>
                    <SolutionStatusBadge status={s.status} className="self-start sm:self-center" />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
