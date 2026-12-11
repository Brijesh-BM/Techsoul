import type { Metadata } from "next";
import { Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ModerationPanel } from "@/components/problems/moderation-panel";
import { ProblemOverview } from "@/components/problems/problem-overview";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert, Skeleton } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { getCurrentUser } from "@/modules/auth/dal";
import { withdrawFromReviewAction } from "@/modules/problems/actions";
import { ACTIVE_STATUSES } from "@/modules/problems/constants";
import { getProblemForViewer, getPublicProblemMeta } from "@/modules/problems/queries";
import { isBookmarked } from "@/modules/bookmarks/queries";
import { trackRecords } from "@/modules/discovery/search";
import { BookmarkButton } from "@/components/discovery/bookmark-button";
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
    <div className="flex max-w-4xl flex-col gap-6">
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

  const later = (what: string, phase: number) => (
    <p className="py-10 text-center text-sm text-muted">
      {what} arrive in Phase {phase} of the build.
    </p>
  );

  return (
    <>
      <Banners problem={problem} query={query} />
      {problem.status === "PENDING_REVIEW" && problem.viewerIsModerator && !problem.isCreator && <ModerationPanel problemId={problem.id} />}

      <div className="flex justify-end gap-2">
        {PUBLIC_STATUSES.includes(problem.status) && (
          <BookmarkButton
            problemId={problem.id}
            initial={saved}
            signedIn={Boolean(user)}
            returnTo={`/problems/${problem.id}`}
            withLabel
          />
        )}
        {problem.isCreator && ACTIVE_STATUSES.includes(problem.status) && (
          <ButtonLink href={`/problems/${problem.id}/edit`} variant="secondary" size="sm">
            <Pencil aria-hidden /> Edit problem
          </ButtonLink>
        )}
      </div>

      <Tabs
        label="Problem workspace"
        items={[
          { id: "overview", label: "Overview", content: <div className="pt-6"><ProblemOverview problem={problem} canDownload={Boolean(user?.emailVerified)} trackRecord={trackRecord} /></div> },
          { id: "solutions", label: "Solutions", content: later("Solutions", 5) },
          { id: "discussion", label: "Discussion", content: later("Discussions and clarifications", 4) },
          { id: "activity", label: "Activity", content: later("The activity timeline and participants", 4) },
        ]}
      />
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
