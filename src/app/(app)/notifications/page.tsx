import type { Metadata } from "next";
import { Bell } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { age } from "@/components/discovery/problem-card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { cn } from "@/lib/cn";
import { requireUser } from "@/modules/auth/dal";
import { markReadAction } from "@/modules/notifications/actions";
import { listNotifications } from "@/modules/notifications/queries";

export const metadata: Metadata = { title: "Notifications" };

/** Notifications (v1 §15): view, open, mark as read, unread count. */
export default function NotificationsPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List />
      </Suspense>
    </div>
  );
}

async function List() {
  const user = await requireUser("/notifications");
  const items = await listNotifications(user.id);
  const unread = items.filter((n) => !n.readAt).length;
  const now = new Date();
  return (
    <>
      <PageHeader eyebrow="Inbox"
        title="Notifications"
        description={unread ? `${unread} unread. Important ones are also emailed — change that in Settings.` : "You're all caught up."}
        actions={
          unread > 0 ? (
            <form action={markReadAction}>
              <input type="hidden" name="id" value="all" />
              <Button type="submit" variant="secondary" size="sm">Mark all as read</Button>
            </form>
          ) : null
        }
      />
      {items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications yet" description="You'll hear about new solutions, reviews, replies, mentions and requirement changes here." />
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border" aria-label="Notifications">
          {items.map((n) => (
            <li key={n.id} className={cn("flex items-start gap-3 px-4 py-3", !n.readAt && "bg-surface/60")}>
              <span aria-hidden className={cn("mt-2 size-1.5 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-accent")} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <Link href={n.url} className={cn("text-sm hover:underline", !n.readAt && "font-medium")}>{n.title}</Link>
                <p className="text-[13px] text-muted">{n.body.charAt(0).toUpperCase() + n.body.slice(1)}</p>
                <time dateTime={n.createdAt.toISOString()} className="text-xs text-subtle">{age(n.createdAt, now)}</time>
              </div>
              {!n.readAt && (
                <form action={markReadAction}>
                  <input type="hidden" name="id" value={n.id} />
                  <Button type="submit" variant="ghost" size="sm" aria-label={`Mark “${n.title}” as read`}>Mark read</Button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
