import { Reveal } from "@/components/motion/reveal";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Compass } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ExploreControls } from "@/components/discovery/explore-controls";
import { cn } from "@/lib/cn";
import { ProblemCard } from "@/components/discovery/problem-card";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { getCurrentUser } from "@/modules/auth/dal";
import { TOGGLES, activeFilterCount, exploreHref, parseExploreParams, type ExploreQuery, type Toggle } from "@/modules/discovery/params";
import { exploreFilterOptions, searchProblems } from "@/modules/discovery/search";

export const metadata: Metadata = {
  title: "Explore Problems",
  description: "Hard, real technical problems across software, AI, data, DevOps, security, IoT and UI/UX — find one you can solve.",
};

export default function ExplorePage({ searchParams }: PageProps<"/explore">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Discovery"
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
  const toggles = (Object.keys(TOGGLES) as Toggle[]).filter((key) => key !== "mine" || user);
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

      <nav aria-label="Quick filters" className="-mt-4 flex flex-wrap gap-2">
        {toggles.map((key) => (
          <Chip key={key} href={exploreHref(query, { [key]: !query[key] })} active={query[key]}>
            {TOGGLES[key]}
          </Chip>
        ))}
        <Chip href={exploreHref(query, { sort: query.sort === "needs" ? (query.q ? "relevance" : "newest") : "needs" })} active={query.sort === "needs"}>
          Unsolved first
        </Chip>
      </nav>

      <section className="flex flex-col gap-3" aria-labelledby="results-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="results-title" className="text-sm text-muted" aria-live="polite">
            <span className="font-semibold text-foreground">{results.total.toLocaleString("en")}</span>{" "}
            {results.total === 1 ? "problem" : "problems"}
            {query.q && <> for “{query.q}”</>}
          </h2>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/space" className="text-[13px] text-muted hover:text-foreground hover:underline">
              Open Space map
            </Link>
            {(activeFilterCount(query) > 0 || query.q) && (
              <Link href="/explore" className="text-[13px] font-medium hover:underline">
                Clear search and filters
              </Link>
            )}
          </div>
        </div>

        {results.items.length === 0 ? (
          <EmptyState
            icon={Compass}
            title={pristine ? "No problems yet" : "No problems match"}
            description={
              pristine
                ? "Be the first: post a hard technical problem with clear acceptance criteria."
                : query.mine
                  ? "Nothing open matches the skills on your profile. Add domains or technologies, or remove the filter."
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

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn("border px-3 py-1.5 text-[13px] transition-colors", active ? "border-foreground bg-foreground text-background" : "border-border text-muted hover:border-border-strong hover:text-foreground")}
    >
      {children}
    </Link>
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
