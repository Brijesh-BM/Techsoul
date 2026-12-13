import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { formatDate } from "@/components/problems/problem-overview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/states";
import { requireStaff } from "@/modules/admin/guard";
import { listUsers } from "@/modules/admin/queries";
import { setRoleAndTrustAction, setUserStatusAction } from "@/modules/moderation/actions";

export const metadata: Metadata = { title: "Users", robots: { index: false } };

/** User management (v1 §17.1): search, suspend / reactivate, role and trust overrides (admins). */
export default function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Admin" title="Users" description="Suspending signs the user out everywhere immediately. Role and trust changes are admin-only. All changes are audited." />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: Pick<PageProps<"/admin/users">, "searchParams">) {
  const staff = await requireStaff("/admin/users");
  const q = typeof (await searchParams).q === "string" ? ((await searchParams).q as string) : "";
  const users = await listUsers(q);
  const admin = staff.role === "ADMIN";
  return (
    <>
      <form method="get" className="flex max-w-md gap-2" role="search">
        <Input name="q" defaultValue={q} placeholder="Username, email or name" aria-label="Search users" />
        <Button type="submit" variant="secondary">Search</Button>
      </form>
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border" aria-label="Users">
        {users.map((u) => (
          <li key={u.id} className="flex flex-col gap-2 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Link href={`/u/${u.username}`} className="font-medium hover:underline">{u.profile?.displayName ?? u.username}</Link>
              <span className="text-[13px] text-muted">@{u.username} · {u.email}</span>
              {u.role !== "USER" && <Badge tone="dark">{u.role}</Badge>}
              {u.status !== "ACTIVE" && <Badge tone="danger">{u.status}</Badge>}
              {!u.emailVerifiedAt && <Badge tone="outline">Unverified</Badge>}
            </div>
            <p className="text-xs text-muted">
              Joined {formatDate(u.createdAt)} · trust {u.trustLevel} · {u._count.problems} problems · {u._count.solutions} solutions · {u._count.reportsFiled} reports filed
              {u.suspensionReason && ` · suspended: ${u.suspensionReason}`}
            </p>
            {u.id !== staff.id && u.status !== "DELETED" && (
              <div className="flex flex-wrap gap-4">
                {u.status === "ACTIVE" ? (
                  <ActionForm action={setUserStatusAction} submitLabel="Suspend" variant="danger" confirm={`Suspend @${u.username}? They are signed out everywhere.`}>
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="hidden" name="suspend" value="1" />
                    <Input name="reason" aria-label="Reason" placeholder="Reason (recorded)" className="h-8 w-56" maxLength={500} />
                  </ActionForm>
                ) : (
                  <ActionForm action={setUserStatusAction} submitLabel="Reactivate">
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="hidden" name="suspend" value="0" />
                  </ActionForm>
                )}
                {admin && (
                  <ActionForm action={setRoleAndTrustAction} submitLabel="Save access">
                    <input type="hidden" name="userId" value={u.id} />
                    <select name="role" defaultValue={u.role} aria-label="Role" className="h-8 rounded-md border border-border bg-panel px-2 text-sm">
                      <option value="USER">User</option>
                      <option value="MODERATOR">Moderator</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                    <select name="trustLevel" defaultValue={String(u.trustLevel)} aria-label="Trust level" className="h-8 rounded-md border border-border bg-panel px-2 text-sm">
                      {[0, 1, 2, 3].map((t) => <option key={t} value={t}>Trust {t}</option>)}
                    </select>
                  </ActionForm>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
