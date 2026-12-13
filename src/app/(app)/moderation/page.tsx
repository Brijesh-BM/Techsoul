import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatDate } from "@/components/problems/problem-overview";
import { PageHeader } from "@/components/ui/page-header";
import { Alert, EmptyState, Skeleton } from "@/components/ui/states";
import { requireUser } from "@/modules/auth/dal";
import { listPendingProblems } from "@/modules/problems/queries";

export const metadata: Metadata = { title: "Moderation" };

/** First-problem moderation queue (Blueprint C10). Moderators and admins only. */
export default function ModerationPage({ searchParams }: PageProps<"/moderation">) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Moderation"
        title="Moderation"
        description="Every user’s first problem waits here before going public. Oldest first. The full admin area arrives in Phase 8."
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Queue({ searchParams }: Pick<PageProps<"/moderation">, "searchParams">) {
  const [user, query] = await Promise.all([requireUser("/moderation"), searchParams]);
  if (user.role !== "MODERATOR" && user.role !== "ADMIN") notFound();
  const pending = await listPendingProblems();

  return (
    <div className="flex flex-col gap-4">
      {query.done === "approve" && <Alert tone="success">Approved — the problem is now public and the creator was emailed.</Alert>}
      {query.done === "return" && <Alert tone="success">Returned — the creator was emailed your feedback.</Alert>}
      {pending.length === 0 ? (
        <EmptyState icon={Inbox} title="The queue is empty" description="New first problems will appear here." />
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
          {pending.map((p) => (
            <li key={p.id} className="flex flex-col gap-1 px-4 py-3.5">
              <Link href={`/problems/${p.id}`} className="text-sm font-medium hover:underline">{p.title}</Link>
              <p className="line-clamp-2 text-[13px] text-muted">{p.summary}</p>
              <p className="text-xs text-subtle">
                {p.category.name} · {p.domain.name} · by {p.creator.profile?.displayName ?? p.creator.username} (joined{" "}
                {formatDate(p.creator.createdAt)}) · submitted {p.submittedForReviewAt ? formatDate(p.submittedForReviewAt) : "—"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
