import type { Metadata } from "next";
import { Flag } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { formatDate } from "@/components/problems/problem-overview";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { requireStaff } from "@/modules/admin/guard";
import { listReports } from "@/modules/admin/queries";
import { resolveReportAction, restoreContentAction } from "@/modules/moderation/actions";
import { REPORT_REASONS, TARGET_LABELS } from "@/modules/moderation/rules";

export const metadata: Metadata = { title: "Reports", robots: { index: false } };

/** Report queue (v1 §17.2, Blueprint D.12): dismiss, remove (kept for the record) or suspend. */
export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Admin" title="Reports" description="Oldest first. Removing hides content from users but keeps it for the record; the author loses 50 reputation. Everything is audited." />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Queue({ searchParams }: Pick<PageProps<"/admin/reports">, "searchParams">) {
  await requireStaff("/admin/reports");
  const q = await searchParams;
  const status = q.status === "resolved" ? "ACTIONED" : q.status === "dismissed" ? "DISMISSED" : "OPEN";
  const reports = await listReports(status);
  return (
    <>
      <nav className="flex gap-3 text-[13px]" aria-label="Report status">
        <Link href="/admin/reports" className={status === "OPEN" ? "font-semibold" : "text-muted hover:text-foreground"}>Open</Link>
        <Link href="/admin/reports?status=resolved" className={status === "ACTIONED" ? "font-semibold" : "text-muted hover:text-foreground"}>Actioned</Link>
        <Link href="/admin/reports?status=dismissed" className={status === "DISMISSED" ? "font-semibold" : "text-muted hover:text-foreground"}>Dismissed</Link>
      </nav>
      {reports.length === 0 ? (
        <EmptyState icon={Flag} title={status === "OPEN" ? "No open reports" : "Nothing here"} description="Reports from users appear here." />
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Reports">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-col gap-2 rounded-lg border border-border p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <Badge tone="warning">{REPORT_REASONS[r.reason]}</Badge>
                <Badge tone="outline">{TARGET_LABELS[r.targetType]}</Badge>
                {r.target.removed && <Badge tone="danger">Removed / suspended</Badge>}
                <span>reported {formatDate(r.createdAt)} by {r.reporter ? `@${r.reporter.username}` : "a deleted user"}</span>
              </div>
              <Link href={r.target.url} className="text-sm font-medium hover:underline">{r.target.title}</Link>
              {r.details && <p className="text-[13px] whitespace-pre-wrap text-muted">“{r.details}”</p>}
              {r.status === "OPEN" ? (
                <ActionForm action={resolveReportAction} submitLabel="Apply">
                  <input type="hidden" name="reportId" value={r.id} />
                  <select name="action" aria-label="Action" defaultValue="dismiss" className="h-8 rounded-md border border-border bg-panel px-2 text-sm">
                    <option value="dismiss">Dismiss (no violation)</option>
                    <option value="remove">Remove content</option>
                    <option value="suspend">Suspend the author</option>
                  </select>
                  <Input name="note" aria-label="Note" placeholder="Note (recorded, shown to the author on removal)" className="h-8 w-72" maxLength={1000} />
                </ActionForm>
              ) : (
                <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted">
                  <span>{r.status === "ACTIONED" ? "Actioned" : "Dismissed"} by @{r.resolvedBy?.username ?? "—"}{r.resolution ? ` — ${r.resolution}` : ""}</span>
                  {r.target.removed && r.targetType !== "USER" && (
                    <ActionForm action={restoreContentAction} submitLabel="Restore content" variant="ghost">
                      <input type="hidden" name="targetType" value={r.targetType} />
                      <input type="hidden" name="targetId" value={r.targetId} />
                    </ActionForm>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
