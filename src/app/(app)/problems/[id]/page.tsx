import type { Metadata } from "next";
import { Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ModerationPanel } from "@/components/problems/moderation-panel";
import { PostedBy, ProblemFacts, ProblemHeader, ProblemOverview, ResourceList } from "@/components/problems/problem-overview";
import { Discussion } from "@/components/workspace/discussion";
import { ReportButton } from "@/components/moderation/report-button";
import { ParticipationPanel } from "@/components/workspace/participation-panel";
import { ActivityTimeline, Clarifications, ParticipantList } from "@/components/workspace/workspace-sections";
import { getWorkspace } from "@/modules/workspace/queries";
import { Contributions } from "@/components/workspace/contributions";
import { listContributions } from "@/modules/contributions/queries";
import { SolutionsTab } from "@/components/solutions/solutions-tab";
import { getAcceptedSolution, listProblemSolutions } from "@/modules/solutions/queries";
import { AcceptedSolutionBanner, ClosedBanner } from "@/components/reviews/problem-outcome";
import { CloseProblemForm, ReactivateProblemForm, ReopenProblemForm } from "@/components/reviews/review-forms";
import { ACCEPTING_STATUSES, reviewOverdue } from "@/modules/solutions/rules";
import { WORKSPACE_OPEN_STATUSES } from "@/modules/workspace/rules";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert, Skeleton } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { getCurrentUser } from "@/modules/auth/dal";
import { withdrawFromReviewAction } from "@/modules/problems/actions";
import { ACTIVE_STATUSES } from "@/modules/problems/constants";
import { getProblemForViewer, getPublicProblemMeta } from "@/modules/problems/queries";
import { isBookmarked } from "@/modules/bookmarks/queries";
import { awaitingResponse, trackRecords } from "@/modules/discovery/search";
import { BookmarkButton } from "@/components/discovery/bookmark-button";
import { WarpArrival } from "@/components/space/warp-arrival";
import { PUBLIC_STATUSES } from "@/modules/problems/constants";

/**
 * Search engines (Blueprint C16): public problems get their real title and summary; anything
 * not public is never indexed and reveals nothing in its metadata.
 */
export async function generateMetadata({ params }: PageProps<"/problems/[id]">): Promise<Metadata> {
  const { id } = await params;
  const problem = await getPublicProblemMeta(id);
  if (!problem) return { title: "Problem", robots: { index: false, follow: false } };
  return {
    title: problem.title,
    description: problem.summary,
    alternates: { canonical: `/problems/${id}` },
    openGraph: { title: problem.title, description: problem.summary, type: "article" },
  };
}

export default function ProblemPage({ params, searchParams }: PageProps<"/problems/[id]">) {
  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <Suspense fallback={<ProblemSkeleton />}>
        <Problem params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Problem({ params, searchParams }: PageProps<"/problems/[id]">) {
  const [{ id }, query, user] = await Promise.all([params, searchParams, getCurrentUser()]);
  const problem = await getProblemForViewer(id, user);
  if (!problem) notFound();
  const [trackRecord, saved] = await Promise.all([
    trackRecords([problem.creatorId]).then((m) => m.get(problem.creatorId)),
    user ? isBookmarked(user.id, problem.id) : false,
  ]);

  const isPublic = PUBLIC_STATUSES.includes(problem.status);
  const joinable = WORKSPACE_OPEN_STATUSES.includes(problem.status);
  const [workspace, solutions, accepted, awaitingSet, contributions] = isPublic
    ? await Promise.all([
        getWorkspace(problem, user),
        listProblemSolutions(problem.id, user),
        getAcceptedSolution(problem.id, problem.resolvedSolutionId),
        awaitingResponse([problem.id]),
        listContributions(problem.id),
      ])
    : [null, [], null, new Set<string>(), []];
  const submittedCount = solutions.filter((s) => s.firstSubmittedAt).length;
  const awaiting = isPublic && awaitingSet.has(problem.id);
  const tab = typeof query.tab === "string" && ["overview", "investigation", "solutions", "discussion", "resources", "activity"].includes(query.tab) ? query.tab : "overview";
  const canDownload = Boolean(user?.emailVerified);

  return (
    <>
      <WarpArrival problemId={problem.id} />
      <Banners problem={problem} query={query} />
      {problem.status === "PENDING_REVIEW" && problem.viewerIsModerator && !problem.isCreator && <ModerationPanel problemId={problem.id} />}

      {accepted && (
        <AcceptedSolutionBanner
          solution={accepted}
          canOpen={accepted.isPublished || problem.isCreator || user?.username === accepted.solver.username || problem.viewerIsModerator}
        />
      )}
      {problem.status === "CLOSED" && <ClosedBanner reason={problem.closeReason} note={problem.closeNote} closedAt={problem.closedAt} />}
      {problem.isCreator && problem.status === "CLOSED" && <ReopenProblemForm problemId={problem.id} />}
      {problem.isCreator && problem.status === "STALE" && <ReactivateProblemForm problemId={problem.id} />}
      {!awaiting && reviewOverdue(problem.reviewWithinDays, solutions) && (
        <Alert tone="warning" title="Review is late">
          The creator promised a review within {problem.reviewWithinDays} days, and a solution has waited longer than that.
        </Alert>
      )}
      {awaiting && (
        <Alert tone="warning" title="Awaiting creator response">
          A solution has waited more than 14 days for the creator{problem.isCreator ? " — please review it" : ""}. This shows on the creator’s track record.
        </Alert>
      )}

      {/* Title first; on wide screens the facts and next step stay beside the workspace. */}
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
        <ProblemHeader problem={problem} />

        <aside aria-label="Problem facts" className="flex flex-col gap-4 lg:sticky lg:top-24 lg:row-span-2 lg:self-start">
          <div className="flex flex-col gap-3 border border-border p-4">
            <ProblemFacts problem={problem} layout="column" />
            {isPublic && !problem.isCreator && ACCEPTING_STATUSES.includes(problem.status) && (
              <ButtonLink href={`/problems/${problem.id}?tab=solutions`}>Solve this problem</ButtonLink>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {isPublic && (
                <BookmarkButton problemId={problem.id} initial={saved} signedIn={Boolean(user)} returnTo={`/problems/${problem.id}`} withLabel />
              )}
              {problem.isCreator && ACTIVE_STATUSES.includes(problem.status) && (
                <ButtonLink href={`/problems/${problem.id}/edit`} variant="secondary" size="sm">
                  <Pencil aria-hidden /> Edit problem
                </ButtonLink>
              )}
            </div>
          </div>
          {workspace && (
            <ParticipationPanel
              problemId={problem.id}
              workingCount={workspace.working.length}
              interestedCount={workspace.interestedCount}
              participation={workspace.viewerParticipation}
              viewer={!user ? "anonymous" : problem.isCreator ? "creator" : !user.emailVerified ? "unverified" : "member"}
              joinable={joinable}
            />
          )}
          <PostedBy problem={problem} trackRecord={trackRecord} />
          {isPublic && user && !problem.isCreator && <ReportButton targetType="PROBLEM" targetId={problem.id} />}
        </aside>

        <div className="min-w-0">
          <Tabs
            label="Problem workspace"
            defaultTab={tab}
            urlParam="tab"
            items={[
              {
                id: "overview",
                label: "Overview",
                content: (
                  <div className="flex flex-col gap-8 pt-6">
                    <ProblemOverview
                      hideHeader
                      problem={problem}
                      canDownload={canDownload}
                      trackRecord={trackRecord}
                      afterCriteria={workspace && workspace.clarifications.length > 0 ? <Clarifications items={workspace.clarifications} mentions={workspace.knownMentions} /> : null}
                    />
                    {workspace && <ParticipantList working={workspace.working} isCreator={problem.isCreator} />}
                    {problem.isCreator && ACCEPTING_STATUSES.includes(problem.status) && <CloseProblemForm problemId={problem.id} />}
                  </div>
                ),
              },
              {
                id: "investigation",
                label: "Investigation",
                count: contributions.length,
                content: isPublic ? (
                  <Contributions
                    problemId={problem.id}
                    items={contributions}
                    viewer={user ? { id: user.id, verified: user.emailVerified } : null}
                    isCreator={problem.isCreator}
                    open={joinable}
                  />
                ) : (
                  <p className="py-10 text-center text-sm text-muted">Contributions open once the problem is public.</p>
                ),
              },
              {
                id: "solutions",
                label: "Solutions",
                count: problem.solutionCount,
                content: isPublic ? (
                  <SolutionsTab
                    problemId={problem.id}
                    solutions={solutions}
                    viewer={user ? { id: user.id, verified: user.emailVerified } : null}
                    isCreator={problem.isCreator}
                    accepting={ACCEPTING_STATUSES.includes(problem.status)}
                    deadlinePassed={Boolean(problem.deadlineAt && problem.deadlineAt < new Date())}
                    compareSlot={
                      problem.isCreator && submittedCount >= 2 ? (
                        <ButtonLink href={`/problems/${problem.id}/compare`} variant="secondary" size="sm" className="self-start">
                          Compare solutions side by side
                        </ButtonLink>
                      ) : null
                    }
                  />
                ) : (
                  <p className="py-10 text-center text-sm text-muted">Solutions open once the problem is public.</p>
                ),
              },
              {
                id: "discussion",
                label: "Discussion",
                count: workspace?.commentCount,
                content: workspace ? (
                  <Discussion
                    problemId={problem.id}
                    creatorId={problem.creatorId}
                    workspace={workspace}
                    viewer={user ? { id: user.id, verified: user.emailVerified } : null}
                    open={joinable}
                  />
                ) : (
                  <p className="py-10 text-center text-sm text-muted">Discussion opens once the problem is public.</p>
                ),
              },
              {
                id: "resources",
                label: "Resources",
                count: problem.resources.length,
                content: (
                  <div className="flex flex-col gap-3 pt-6">
                    <p className="text-[13px] text-muted">Supplied by the problem creator. Solver deliverables are part of solutions, not resources.</p>
                    <ResourceList resources={problem.resources} canDownload={canDownload} />
                  </div>
                ),
              },
              {
                id: "activity",
                label: "Activity",
                content: workspace ? <ActivityTimeline items={workspace.activities} /> : <p className="py-10 text-center text-sm text-muted">No public activity yet.</p>,
              },
            ]}
          />
        </div>
      </div>
    </>
  );
}

function Banners({
  problem,
  query,
}: {
  problem: NonNullable<Awaited<ReturnType<typeof getProblemForViewer>>>;
  query: Record<string, string | string[] | undefined>;
}) {
  if (problem.status === "DRAFT" && problem.isCreator) {
    return (
      <Alert title="Draft — only you can see this">
        <Link href={`/problems/${problem.id}/edit?step=5`} className="font-medium underline underline-offset-2">Continue editing</Link> and publish when it’s ready.
      </Alert>
    );
  }
  if (problem.status === "PENDING_REVIEW" && problem.isCreator) {
    return (
      <Alert tone={query.submitted ? "success" : "info"} title={query.submitted ? "Submitted for review" : "Waiting for review"}>
        <p>
          Your first problem is checked by a moderator before it goes public — usually within a day. We’ll email you when
          it’s live, or if it needs a few changes.
        </p>
        <form action={withdrawFromReviewAction} className="mt-2">
          <input type="hidden" name="problemId" value={problem.id} />
          <Button type="submit" variant="secondary" size="sm">Withdraw to edit</Button>
        </form>
      </Alert>
    );
  }
  if (query.published && problem.isCreator) {
    return <Alert tone="success" title="Your problem is live">Solvers can now find it, ask questions and submit solutions.</Alert>;
  }
  if (query.updated && problem.isCreator) {
    return <Alert tone="success" title="Changes saved">The requirements were saved as revision {problem.currentRevision}.</Alert>;
  }
  if (problem.status === "REMOVED") {
    return <Alert tone="error" title="Removed">This problem was removed by a moderator and is hidden from everyone else.</Alert>;
  }
  return null;
}

function ProblemSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-5 w-64" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  );
}
