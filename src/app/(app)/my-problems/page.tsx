import type { Metadata } from "next";
import { FolderKanban, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate } from "@/components/problems/problem-overview";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { Alert, EmptyState, Skeleton } from "@/components/ui/states";
import { ProblemStatusBadge } from "@/components/ui/status-badge";
import { requireUser } from "@/modules/auth/dal";
import { listMyProblems } from "@/modules/problems/queries";
import { reviewQueue } from "@/modules/dashboard/queries";

export const metadata: Metadata = { title: "My Problems" };

export default function MyProblemsPage({ searchParams }: PageProps<"/my-problems">) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Workspace"
        title="My Problems"
        description="Problems you have posted and the solutions waiting for your review."
        actions={
          <ButtonLink href="/problems/new">
            <Plus aria-hidden /> Post a Problem
          </ButtonLink>
        }
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: Pick<PageProps<"/my-problems">, "searchParams">) {
  const [user, query] = await Promise.all([requireUser("/my-problems"), searchParams]);
  const [problems, queue] = await Promise.all([listMyProblems(user.id), reviewQueue(user.id)]);

  if (problems.length === 0) {
    return (
      <EmptyState
        icon={FolderKanban}
        title="No problems yet"
        description="Stuck on something hard? Post it with clear acceptance criteria and let solvers take it on."
        action={<ButtonLink href="/problems/new">Post your first problem</ButtonLink>}
      />
    );
  }

  const groups = [
    { title: "Drafts", items: problems.filter((p) => p.status === "DRAFT") },
    { title: "Waiting for review", items: problems.filter((p) => p.status === "PENDING_REVIEW") },
    { title: "Published", items: problems.filter((p) => p.status !== "DRAFT" && p.status !== "PENDING_REVIEW") },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-8">
      {query.deleted && <Alert tone="success">Draft deleted.</Alert>}
      {groups.map((group) => (
        <section key={group.title} className="flex flex-col gap-3">
          <SectionTitle>
            {group.title} <span className="font-normal text-muted">({group.items.length})</span>
          </SectionTitle>
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {group.items.map((p) => (
              <li key={p.id} className="flex flex-col gap-1.5 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link
                    href={p.status === "DRAFT" ? `/problems/${p.id}/edit?step=${p.moderationNote ? 5 : 2}` : `/problems/${p.id}`}
                    className="truncate text-sm font-medium hover:underline"
                  >
                    {p.title || "Untitled draft"}
                  </Link>
                  <p className="truncate text-[13px] text-muted">
                    {p.category.name} · {p.domain.name} · {p.publishedAt ? `published ${formatDate(p.publishedAt)}` : `edited ${formatDate(p.updatedAt)}`}
                  </p>
                  {p.status === "DRAFT" && p.moderationNote && (
                    <p className="text-[13px] text-warning">A moderator asked for changes — open the draft to see them.</p>
                  )}
                </div>
                {(queue.get(p.id) ?? 0) > 0 && (
                  <Link href={`/problems/${p.id}?tab=solutions`} className="self-start rounded-full bg-foreground px-2 py-0.5 text-xs font-medium text-background sm:self-center">
                    {queue.get(p.id)} to review
                  </Link>
                )}
                <ProblemStatusBadge status={p.status} className="self-start sm:self-center" />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
