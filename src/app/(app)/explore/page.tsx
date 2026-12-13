import { Reveal } from "@/components/motion/reveal";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Compass, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ExploreControls } from "@/components/discovery/explore-controls";
import { MissionCard, WaitingRow } from "@/components/discovery/mission-card";
import { ProblemCard } from "@/components/discovery/problem-card";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { getCurrentUser } from "@/modules/auth/dal";
import { activeFilterCount, exploreHref, parseExploreParams, type ExploreQuery } from "@/modules/discovery/params";
import { exploreFilterOptions, problemsNeedingFirstSolution, searchProblems } from "@/modules/discovery/search";

export const metadata: Metadata = {
  title: "Explore Problems",
  description: "Hard, real technical problems across software, AI, data, DevOps, security, IoT and UI/UX — find one you can solve.",
};

export default function ExplorePage({ searchParams }: PageProps<"/explore">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Explore Problems"
        description="Find a problem that matches your skills. Every problem lists its acceptance criteria, so you know what “solved” means before you start."
      />
      <Suspense fallback={<ExploreSkeleton />}>
        <Explore searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Explore({ searchParams }: Pick<PageProps<"/explore">, "searchParams">) {
  const query = parseExploreParams(await searchParams);
  const user = await getCurrentUser();
  const [options, results] = await Promise.all([exploreFilterOptions(), searchProblems(query, user?.id ?? null)]);
  const pristine = !query.q && activeFilterCount(query) === 0 && query.page === 1 && query.sort === "newest";
  const spotlight = pristine ? await problemsNeedingFirstSolution(user?.id ?? null) : [];
  const now = new Date();
  const returnTo = exploreHref(query, { page: query.page });

  // A technology chosen via URL that no public problem uses yet still shows as selected.
  const technologies =
    query.tech && !options.technologies.some((t) => t.slug === query.tech)
      ? [...options.technologies, { slug: query.tech, name: query.tech, kind: "OTHER" }]
      : options.technologies;

  return (
    <div className="flex flex-col gap-8">
      <ExploreControls query={query} domains={options.domains} categories={options.categories} technologies={technologies} />

      {spotlight.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="needs-first">
          <div className="flex items-end justify-between gap-4">
            <div>
              <SectionTitle className="flex items-center gap-2">
                <Sparkles className="size-4 text-accent" aria-hidden />
                <span id="needs-first">Needs a first solution</span>
              </SectionTitle>
              <p className="text-[13px] text-muted">Open problems nobody has solved yet, longest-waiting first.</p>
            </div>
            <Link href={exploreHref(query, { sort: "needs" })} className="shrink-0 text-[13px] font-medium hover:underline">
              See all
            </Link>
          </div>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Reveal>
              <MissionCard problem={spotlight[0]} now={now} />
            </Reveal>
            {spotlight.length > 1 && (
              <div className="grid gap-3">
                {spotlight.slice(1).map((p, i) => (
                  <Reveal key={p.id} delay={120 + i * 80}>
                    <WaitingRow problem={p} now={now} />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="results-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="results-title" className="text-sm text-muted" aria-live="polite">
            <span className="font-semibold text-foreground">{results.total.toLocaleString("en")}</span>{" "}
            {results.total === 1 ? "problem" : "problems"}
            {query.q && <> for “{query.q}”</>}
          </h2>
          {(activeFilterCount(query) > 0 || query.q) && (
            <Link href="/explore" className="text-[13px] font-medium hover:underline">
              Clear search and filters
            </Link>
          )}
        </div>

        {results.items.length === 0 ? (
          <EmptyState
            icon={Compass}
            title={pristine ? "No problems yet" : "No problems match"}
            description={
              pristine
                ? "Be the first: post a hard technical problem with clear acceptance criteria."
                : "Try fewer filters, a different word, or include resolved and closed problems."
            }
            action={
              pristine ? (
                <ButtonLink href="/problems/new">Post a Problem</ButtonLink>
              ) : (
                <>
                  <ButtonLink href={exploreHref(query, { status: "all" })} variant="secondary">Include all statuses</ButtonLink>
                  <ButtonLink href="/explore" variant="ghost">Clear filters</ButtonLink>
                </>
              )
            }
          />
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {results.items.map((p, i) => (
              <Reveal key={p.id} delay={Math.min(i, 8) * 45}>
                <ProblemCard problem={p} signedIn={Boolean(user)} returnTo={returnTo} now={now} />
              </Reveal>
            ))}
          </div>
        )}

        {results.pageCount > 1 && <Pagination query={query} pageCount={results.pageCount} />}
      </section>
    </div>
  );
}

function Pagination({ query, pageCount }: { query: ExploreQuery; pageCount: number }) {
  const page = Math.min(query.page, pageCount);
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 pt-2">
      {page > 1 ? (
        <ButtonLink href={exploreHref(query, { page: page - 1 })} variant="secondary" size="sm" rel="prev">
          <ArrowLeft aria-hidden /> Previous
        </ButtonLink>
      ) : (
        <span />
      )}
      <span className="text-[13px] text-muted">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <ButtonLink href={exploreHref(query, { page: page + 1 })} variant="secondary" size="sm" rel="next">
          Next <ArrowRight aria-hidden />
        </ButtonLink>
      ) : (
        <span />
      )}
    </nav>
  );
}

function ExploreSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-40 w-full" />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-36 w-full" />
      ))}
    </div>
  );
}
