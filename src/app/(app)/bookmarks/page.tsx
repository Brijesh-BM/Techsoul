import { Reveal } from "@/components/motion/reveal";
import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { Suspense } from "react";
import { ProblemCard } from "@/components/discovery/problem-card";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { requireUser } from "@/modules/auth/dal";
import { listBookmarkedProblems } from "@/modules/bookmarks/queries";

export const metadata: Metadata = { title: "Bookmarks" };

/** Saved problems (v1 §16.1). Saving a problem is not participation. */
export default function BookmarksPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Saved"
        title="Bookmarks"
        description="Problems you saved to come back to. Saving a problem doesn’t join it — nobody is notified."
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List />
      </Suspense>
    </div>
  );
}

async function List() {
  const user = await requireUser("/bookmarks");
  const problems = await listBookmarkedProblems(user.id);
  if (problems.length === 0) {
    return (
      <EmptyState
        icon={Bookmark}
        title="No saved problems yet"
        description="Use the bookmark icon on any problem to keep it here."
        action={<ButtonLink href="/explore">Explore problems</ButtonLink>}
      />
    );
  }
  const now = new Date();
  return (
    <div className="flex flex-col gap-3">
      {problems.map((p, i) => (
        <Reveal key={p.id} delay={Math.min(i, 8) * 45}>
          <ProblemCard problem={p} signedIn returnTo="/bookmarks" now={now} />
        </Reveal>
      ))}
    </div>
  );
}
