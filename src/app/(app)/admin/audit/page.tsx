import type { Metadata } from "next";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/states";
import { requireStaff } from "@/modules/admin/guard";
import { listAuditLog } from "@/modules/admin/queries";

export const metadata: Metadata = { title: "Moderation history", robots: { index: false } };

/** Moderation history (v1 §17.3, §22): the audit trail of administrative actions. */
export default function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Admin" title="Moderation history" description="Every administrative and security-relevant action, newest first. Entries can't be edited or deleted from the app." />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Log searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

async function Log({ searchParams }: Pick<PageProps<"/admin/audit">, "searchParams">) {
  await requireStaff("/admin/audit");
  const sp = await searchParams;
  const prefix = typeof sp.action === "string" ? sp.action : "";
  const entries = await listAuditLog(prefix);
  return (
    <>
      <form method="get" className="flex max-w-md gap-2">
        <Input name="action" defaultValue={prefix} placeholder="Filter by action, e.g. moderation. or admin.user" aria-label="Filter by action" />
        <Button type="submit" variant="secondary">Filter</Button>
      </form>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[40rem] text-left text-[13px]">
          <thead className="bg-surface text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">When (UTC)</th>
              <th className="px-3 py-2 font-medium">Who</th>
              <th className="px-3 py-2 font-medium">Action</th>
              <th className="px-3 py-2 font-medium">Target</th>
              <th className="px-3 py-2 font-medium">Details</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id} className="border-t border-border align-top">
                <td className="px-3 py-2 whitespace-nowrap">{fmt.format(e.createdAt)}</td>
                <td className="px-3 py-2">{e.actor ? `@${e.actor.username}` : "system"}</td>
                <td className="px-3 py-2 font-mono text-xs">{e.action}</td>
                <td className="px-3 py-2 font-mono text-xs">{e.targetType ? `${e.targetType} ${e.targetId}` : "—"}</td>
                <td className="max-w-xs px-3 py-2 font-mono text-xs break-all text-muted">{e.metadata ? JSON.stringify(e.metadata) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
