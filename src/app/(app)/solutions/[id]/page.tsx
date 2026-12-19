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
import { VerificationSection } from "@/components/verification/verification-section";
import { RunnerCheckButton } from "@/components/verification/runner-button";
import { QuickChallengeRetry } from "@/components/solutions/quick-challenge-submit";
import { getRunnerAvailability } from "@/modules/runner/executor";
import { getChallengeSpec } from "@/modules/runner/rules";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import { createRevisionAction, withdrawSolutionAction } from "@/modules/solutions/actions";
import { canTransition } from "@/modules/solutions/rules";
import { getSolutionForViewer, isStaff } from "@/modules/solutions/service";
import { AppealForm, AppealResponseForm, HonorableMentionForm, PublishToggle, ReviewPanel } from "@/components/reviews/review-forms";
import { ReviewHistory, WhatChanged } from "@/components/reviews/what-changed";
import { formatDate } from "@/components/problems/problem-overview";
import { ReportButton } from "@/components/moderation/report-button";
import { startReviewAction } from "@/modules/reviews/actions";
import { canAppeal } from "@/modules/reviews/rules";
import { ACCEPTING_STATUSES } from "@/modules/solutions/rules";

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
  const latestSubmitted = solution.versions.find((v) => v.submittedAt);
  const previous = solution.versions.find((v) => v.submittedAt && v.number < version.number);
  const insider = solution.isSolver || solution.isCreator || solution.viewerIsStaff;
  const problemActive = ACCEPTING_STATUSES.includes(solution.problem.status);
  const reviewable = solution.isCreator && problemActive && ["SUBMITTED", "UNDER_REVIEW", "REVISED"].includes(solution.status) && latestSubmitted;
  const rejectedAt = solution.events.findLast((e) => e.to === "REJECTED")?.createdAt;
  const creatorScore = new Map(latestSubmitted?.assessments.filter((a) => a.by === "CREATOR").map((a) => [a.criterionIndex, a]) ?? []);
  const selfRows = latestSubmitted?.assessments.filter((a) => a.by === "SOLVER") ?? [];
  const challengeSpec = getChallengeSpec(solution.problem.id);
  const runnerAvailability = challengeSpec && insider ? getRunnerAvailability() : null;

  return (
    <>
      <ButtonLink href={`/problems/${solution.problem.id}?tab=solutions`} variant="ghost" size="sm" className="-ml-3 self-start">
        <ArrowLeft aria-hidden /> {solution.problem.title}
      </ButtonLink>

      {solution.removedAt && (
        <Alert tone="error" title="Removed by a moderator">
          This solution is hidden from everyone except {solution.isSolver ? "you" : "the solver"} and moderators.
        </Alert>
      )}
      {solution.viewerIsStaff && !solution.isPublished && (
        <Alert title="Moderator access">You are viewing a sealed solution for moderation. This view is recorded in the audit log.</Alert>
      )}

      {query.submitted && solution.isSolver && (
        query.check === "failed" ? (
          <Alert tone="warning" title="Submitted — automated tests failed">
            Your fix was saved, and the canonical test suite reported failures below. Update your code and submit a new version when ready.
          </Alert>
        ) : query.check === "error" ? (
          <Alert tone="warning" title="Submitted — automated check could not run">
            Your fix was saved, but the isolated test runner encountered an error. You can re-run automated tests below.
          </Alert>
        ) : query.check === "passed" ? (
          <Alert tone="success" title="Submitted — all automated tests passed">
            Every canonical test passed and Level 4 Verified was recorded. The creator has been notified for final review.
          </Alert>
        ) : (
          <Alert tone="success" title="Submitted">
            Your solution is sealed: only you and the problem creator can see it. You’ll be notified when it is reviewed. If it’s accepted on a public problem, it becomes public, including its files. You can unpublish it anytime.
          </Alert>
        )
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

      {version.problemRevision !== null && version.submittedAt && version.problemRevision < solution.problem.currentRevision && insider && (
        <Alert tone="warning" title="Requirements updated after this submission">
          This version answers requirement revision {version.problemRevision}; the problem is now at revision {solution.problem.currentRevision}.
          It is reviewed against the requirements it was submitted under.
        </Alert>
      )}

      {solution.status === "ACCEPTED" && (
        <Alert tone="success" title="Accepted solution">
          The creator accepted this solution{solution.acceptedAt ? ` on ${formatDate(solution.acceptedAt)}` : ""}. The license chosen by the solver was granted.
        </Alert>
      )}

      {reviewable && ["SUBMITTED", "REVISED"].includes(solution.status) && (
        <form action={startReviewAction} className="flex flex-wrap items-center justify-between gap-3 border border-border bg-surface p-3">
          <p className="text-[13px] text-muted">Let the solver know you’ve started reviewing this version.</p>
          <input type="hidden" name="solutionId" value={solution.id} />
          <Button type="submit" variant="secondary" size="sm">Start review</Button>
        </form>
      )}
      {reviewable && (
        <ReviewPanel
          solutionId={solution.id}
          rows={selfRows.map((a) => ({
            text: a.criterionText,
            required: a.required,
            evidence: latestSubmitted.artifacts.filter((x) => a.criterionId && x.criterionIds.includes(a.criterionId)).map((x) => x.label),
            selfResult: a.result,
            selfNote: a.note,
            result: creatorScore.get(a.criterionIndex)?.result ?? null,
            note: creatorScore.get(a.criterionIndex)?.note ?? null,
          }))}
        />
      )}
      {solution.isCreator && solution.status === "APPEALED" && solution.appeal?.status === "OPEN" && (
        <AppealResponseForm solutionId={solution.id} reason={solution.appeal.reason} />
      )}
      {solution.isCreator && solution.firstSubmittedAt && !["ACCEPTED", "WITHDRAWN"].includes(solution.status) && (
        <HonorableMentionForm solutionId={solution.id} given={solution.honorableMention} note={solution.honorableNote} />
      )}
      {!solution.isCreator && solution.honorableMention && (
        <Alert tone="success" title="Honorable mention">{solution.honorableNote ?? "The creator recognised this solution."}</Alert>
      )}
      {solution.isSolver && solution.status === "REJECTED" && rejectedAt && canAppeal(rejectedAt, Boolean(solution.appeal)) && <AppealForm solutionId={solution.id} />}
      {solution.isSolver && solution.appeal && (
        <p className="text-[13px] text-muted">Appeal: {solution.appeal.status.replaceAll("_", " ").toLowerCase()}{solution.appeal.response ? ` — “${solution.appeal.response}”` : ""}</p>
      )}
      {solution.isSolver && ["ACCEPTED", "NOT_SELECTED"].includes(solution.status) && ["RESOLVED", "CLOSED"].includes(solution.problem.status) && (
        <PublishToggle solutionId={solution.id} published={solution.isPublished} />
      )}

      <VersionContent version={version} />

      {challengeSpec && insider && version.submittedAt && !solution.removedAt && solution.status !== "WITHDRAWN" && runnerAvailability && (
        <RunnerCheckButton
          solutionId={solution.id}
          versionId={version.id}
          entryFile={challengeSpec.entryFile}
          enabled={runnerAvailability.enabled}
          disabledReason={runnerAvailability.enabled ? undefined : runnerAvailability.reason}
        />
      )}

      {challengeSpec && solution.isSolver && problemActive && !solution.removedAt && !["ACCEPTED", "NOT_SELECTED", "DRAFT"].includes(solution.status) && (
        <QuickChallengeRetry
          solutionId={solution.id}
          entryFile={challengeSpec.entryFile}
          runtime={challengeSpec.runtime}
          initialCode={
            version.artifacts.find((a) => a.source === "SNIPPET" && a.label.trim().toLowerCase() === challengeSpec.entryFile.toLowerCase())?.snippet ??
            version.artifacts.find((a) => a.source === "SNIPPET" && a.snippet)?.snippet ??
            undefined
          }
        />
      )}

      <VerificationSection
        solutionId={solution.id}
        version={version}
        viewer={user ? { id: user.id, emailVerified: user.emailVerified, isSolver: solution.isSolver, isCreator: solution.isCreator, isStaff: isStaff(user) } : null}
        open={!solution.removedAt && solution.status !== "WITHDRAWN"}
      />

      {previous && insider && <WhatChanged current={version} previous={previous} />}

      {insider && <ReviewHistory reviews={solution.reviews} />}

      {user && !solution.isSolver && <ReportButton targetType="SOLUTION" targetId={solution.id} label="Report this solution" />}

      <section className="flex flex-col gap-3 border-t border-border pt-6">
        <h2 className="text-base font-semibold">Status history</h2>
        <StatusHistory events={solution.events} />
      </section>
    </>
  );
}
