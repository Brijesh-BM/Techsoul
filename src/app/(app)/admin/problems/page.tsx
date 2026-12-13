import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { formatDate } from "@/components/problems/problem-overview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/states";
import { ProblemStatusBadge, problemStatuses, type ProblemStatus } from "@/components/ui/status-badge";
import { requireStaff } from "@/modules/admin/guard";
import { listProblemsForAdmin } from "@/modules/admin/queries";
import { restoreContentAction } from "@/modules/moderation/actions";

export const metadata: Metadata = { title: "Problems", robots: { index: false } };

/** Problem management (v1 §17.1). Removal happens through a report, so it is always explained; restore is here. */
export default function AdminProblemsPage({ searchParams }: PageProps<"/admin/problems">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Admin" title="Problems" description="Every problem, any status. To remove one, act on a report so there is always a recorded reason." />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: Pick<PageProps<"/admin/problems">, "searchParams">) {
  await requireStaff("/admin/problems");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" && (problemStatuses as string[]).includes(sp.status) ? (sp.status as ProblemStatus) : null;
  const problems = await listProblemsForAdmin(q, status);
  return (
    <>
      <form method="get" className="flex flex-wrap gap-2" role="search">
        <Input name="q" defaultValue={q} placeholder="Title contains…" aria-label="Search problems" className="max-w-xs" />
        <select name="status" defaultValue={status ?? ""} aria-label="Status" className="h-9 rounded-md border border-border bg-panel px-2 text-sm">
          <option value="">Any status</option>
          {problemStatuses.map((s) => <option key={s} value={s}>{s.replace("_", " ").toLowerCase()}</option>)}
        </select>
        <Button type="submit" variant="secondary">Filter</Button>
      </form>
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border" aria-label="Problems">
        {problems.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-1 flex-col">
              <Link href={`/problems/${p.id}`} className="truncate text-sm font-medium hover:underline">{p.title || "Untitled draft"}</Link>
              <span className="text-xs text-muted">
                @{p.creator.username} · {p.domain.name} · {p.solutionCount} solutions · {p.commentCount} comments · updated {formatDate(p.updatedAt)}
              </span>
            </div>
            <ProblemStatusBadge status={p.status} />
            {p.status === "REMOVED" && (
              <ActionForm action={restoreContentAction} submitLabel="Restore" variant="ghost">
                <input type="hidden" name="targetType" value="PROBLEM" />
                <input type="hidden" name="targetId" value={p.id} />
              </ActionForm>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
