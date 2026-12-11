import type { Metadata } from "next";
import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmSubmitButton } from "@/components/forms/confirm-submit";
import { SealedNote, StatusHistory, VersionContent } from "@/components/solutions/solution-view";
import { Avatar } from "@/components/ui/avatar";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert, Skeleton } from "@/components/ui/states";
import { SolutionStatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import { getCurrentUser } from "@/modules/auth/dal";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import { createRevisionAction, withdrawSolutionAction } from "@/modules/solutions/actions";
import { canTransition } from "@/modules/solutions/rules";
import { getSolutionForViewer } from "@/modules/solutions/service";

export const metadata: Metadata = { title: "Solution", robots: { index: false } };

export default function SolutionPage({ params, searchParams }: PageProps<"/solutions/[id]">) {
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
        <SolutionDetailView params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SolutionDetailView({ params, searchParams }: PageProps<"/solutions/[id]">) {
  const [{ id }, query, user] = await Promise.all([params, searchParams, getCurrentUser()]);
  const solution = await getSolutionForViewer(id, user);
  if (!solution || solution.versions.length === 0) notFound();

  const requested = Number(query.v);
  const version = solution.versions.find((v) => v.number === requested) ?? solution.versions[0];
  const draft = solution.isSolver ? solution.versions.find((v) => !v.submittedAt) : undefined;
  const name = solution.solver.profile?.displayName ?? solution.solver.username;

  return (
    <>
      <ButtonLink href={`/problems/${solution.problem.id}?tab=solutions`} variant="ghost" size="sm" className="-ml-3 self-start">
        <ArrowLeft aria-hidden /> {solution.problem.title}
      </ButtonLink>

      {query.submitted && solution.isSolver && (
        <Alert tone="success" title="Submitted">
          Your solution is sealed: only you and the problem creator can see it. You’ll be notified when it is reviewed.
        </Alert>
      )}

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SolutionStatusBadge status={solution.status} />
          <SealedNote isPublished={solution.isPublished} />
        </div>
        <h1 className="text-2xl leading-tight font-semibold tracking-tight">{version.title || "Untitled solution"}</h1>
        {version.summary && <p className="text-[15px] leading-relaxed text-muted">{version.summary}</p>}
        <div className="flex items-center gap-2 text-[13px] text-muted">
          <Avatar name={name} src={avatarUrl(solution.solver.profile?.avatarKey)} size="sm" />
          <Link href={`/u/${solution.solver.username}`} className="font-medium text-foreground hover:underline">{name}</Link>
        </div>
      </header>

      {solution.versions.length > 1 && (
        <nav aria-label="Versions" className="flex flex-wrap gap-1">
          {solution.versions.map((v) => (
            <Link
              key={v.id}
              href={`/solutions/${solution.id}?v=${v.number}`}
              aria-current={v.id === version.id ? "page" : undefined}
              className={cn("rounded-sm border px-2.5 py-1 text-[13px]", v.id === version.id ? "border-foreground bg-surface font-medium" : "border-border text-muted hover:text-foreground")}
            >
              Version {v.number}
              {!v.submittedAt && " (draft)"}
            </Link>
          ))}
        </nav>
      )}

      {solution.isSolver && (
        <div className="flex flex-wrap gap-2">
          {draft && (
            <ButtonLink href={`/solutions/${solution.id}/edit`} size="sm">
              <Pencil aria-hidden /> Continue draft
            </ButtonLink>
          )}
          {solution.status === "CHANGES_REQUESTED" && !draft && (
            <form action={createRevisionAction}>
              <input type="hidden" name="solutionId" value={solution.id} />
              <Button type="submit" size="sm">Create revision</Button>
            </form>
          )}
          {solution.firstSubmittedAt && canTransition(solution.status, "WITHDRAWN") && (
            <form action={withdrawSolutionAction}>
              <input type="hidden" name="solutionId" value={solution.id} />
              <ConfirmSubmitButton variant="ghost" size="sm" confirmMessage="Withdraw this solution? The creator will no longer review it.">
                Withdraw solution
              </ConfirmSubmitButton>
            </form>
          )}
        </div>
      )}

      <VersionContent version={version} />

      <section className="flex flex-col gap-3 border-t border-border pt-6">
        <h2 className="text-base font-semibold">Status history</h2>
        <StatusHistory events={solution.events} />
      </section>
    </>
  );
}
