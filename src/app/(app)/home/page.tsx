import type { Metadata } from "next";
import { ArrowUpRight, Compass, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { DayGreeting } from "@/components/dashboard/day-greeting";
import { ProblemCard } from "@/components/discovery/problem-card";
import { CardGlowLayer } from "@/components/motion/card-glow";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { formatDate } from "@/components/problems/problem-overview";
import { LifecycleTrack } from "@/components/solutions/lifecycle-track";
import { ButtonLink } from "@/components/ui/button";
import { DotMorph } from "@/components/ui/dot-morph";
import { NightSection } from "@/components/ui/page-header";
import { Alert, Skeleton } from "@/components/ui/states";
import { ProblemStatusBadge, type SolutionStatus } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import { codename } from "@/lib/codename";
import { requireUser } from "@/modules/auth/dal";
import { attentionCounts, matchingProblems, ongoingWork } from "@/modules/dashboard/queries";
import { problemsNeedingFirstSolution } from "@/modules/discovery/search";

export const metadata: Metadata = { title: "Home" };

const dateFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Home: what needs you, your work, then problems that fit (v1 §5.2, Blueprint D.3). */
export default function HomePage({ searchParams }: PageProps<"/home">) {
  return (
    <div className="flex flex-col gap-10">
      <Suspense fallback={<Skeleton className="h-52 w-full rounded-2xl" />}>
        <Bridge searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

/** The header "bridge": greeting, today's date and a one-line briefing written from real counts. */
async function Bridge({ searchParams }: Pick<PageProps<"/home">, "searchParams">) {
  const [user, params] = await Promise.all([requireUser("/home"), searchParams]);
  const [attention, work] = await Promise.all([attentionCounts(user.id), ongoingWork(user.id)]);
  const firstName = user.displayName.split(" ")[0];

  const briefing: string[] = [];
  if (attention.toReview) briefing.push(`${attention.toReview} ${attention.toReview === 1 ? "solution is" : "solutions are"} waiting for your review`);
  if (attention.changesRequested) briefing.push(`${attention.changesRequested} ${attention.changesRequested === 1 ? "solution needs" : "solutions need"} changes`);
  if (work.length) briefing.push(`you're working on ${work.length} ${work.length === 1 ? "problem" : "problems"}`);
  const line = briefing.length
    ? briefing.join(" · ").replace(/^./, (c) => c.toUpperCase()) + "."
    : "All clear. A good moment to pick up a new problem.";

  return (
    <div className="flex flex-col gap-5">
      <header className="flex animate-fade-up flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[11px] tracking-[0.2em] text-subtle uppercase">{dateFmt.format(new Date())}</p>
          <h1 className="text-[2rem] leading-tight font-medium tracking-[-0.045em] sm:text-[2.6rem]">
            <DayGreeting name={firstName} welcome={params.welcome === "1"} />
          </h1>
          <p className="max-w-xl text-[15px] text-muted">{line}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/explore?sort=needs">
            <Compass aria-hidden /> Find a problem
          </ButtonLink>
          <ButtonLink href="/problems/new/quick" variant="secondary">
            Ask a question
          </ButtonLink>
        </div>
      </header>
      {!user.onboardingCompleted && (
        <Alert title="Finish setting up your profile">
          Add your domains and technologies so we can match you with problems.{" "}
          <Link href="/onboarding" className="font-medium underline underline-offset-2">Continue setup</Link>
        </Alert>
      )}
    </div>
  );
}

async function Dashboard() {
  const user = await requireUser("/home");
  const [attention, work, matching, needs] = await Promise.all([
    attentionCounts(user.id),
    ongoingWork(user.id),
    matchingProblems(user.id),
    problemsNeedingFirstSolution(user.id, 2),
  ]);
  const now = new Date();

  return (
    <>
      <section aria-label="Needs your attention" className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        <Count index="01" delay={0} label="Solutions to review" value={attention.toReview} href="/my-problems" alert={attention.toReview > 0} />
        <Count index="02" delay={60} label="Changes requested of you" value={attention.changesRequested} href="/my-solutions" alert={attention.changesRequested > 0} />
        <Count index="03" delay={120} label="Solution drafts" value={attention.drafts} href="/my-solutions" />
        <Count index="04" delay={180} label="Unread notifications" value={attention.unread} href="/notifications" alert={attention.unread > 0} />
      </section>

      <Section title="My ongoing work" action={<Link href="/my-solutions">My Solutions</Link>}>
        {work.length === 0 ? (
          <div className="card-glow flex flex-col gap-4 border border-border bg-panel p-5 hover:border-border-strong sm:flex-row sm:items-center sm:justify-between">
            <CardGlowLayer />
            <div className="relative flex items-center gap-4">
              <div className="flex size-14 shrink-0 items-center justify-center border border-border bg-background/80">
                <DotMorph cyclePreset="idle" size={48} />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">No active attempts yet</p>
                <p className="text-sm text-muted">Pick a real debugging challenge or open problem to start building verified proof.</p>
              </div>
            </div>
            <div className="relative flex shrink-0 flex-wrap items-center gap-2">
              <ButtonLink href="/explore?sort=needs" size="sm">Find a problem</ButtonLink>
              <ButtonLink href="/space" variant="secondary" size="sm">Open Space map</ButtonLink>
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {work.map((w, i) => {
              const href = w.solution
                ? w.solution.status === "DRAFT" ? `/solutions/${w.solution.id}/edit` : `/solutions/${w.solution.id}`
                : `/problems/${w.id}`;
              return (
                <Reveal as="li" key={w.id} delay={Math.min(i, 6) * 50}>
                  <div className="group grid gap-4 border border-border bg-panel/80 p-4 backdrop-blur-sm transition-[border-color,box-shadow] duration-300 hover:border-border-strong hover:shadow-lift md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-center">
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex items-center gap-2 text-xs text-muted">
                        <span className="font-mono text-[10.5px] tracking-wider">{codename(w.id)}</span>
                        <ProblemStatusBadge status={w.status} />
                        {!w.solution && w.etaAt && <span>· ETA {formatDate(w.etaAt)}</span>}
                      </div>
                      <Link href={`/problems/${w.id}`} className="truncate text-[15px] font-medium hover:underline">{w.title}</Link>
                    </div>
                    <Link href={href} className="flex items-center gap-3" aria-label={`Open your work on ${w.title}`}>
                      <LifecycleTrack status={(w.solution?.status as SolutionStatus | undefined) ?? null} className="flex-1" />
                      <ArrowUpRight className="size-4 shrink-0 text-subtle transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" aria-hidden />
                    </Link>
                  </div>
                </Reveal>
              );
            })}
          </ul>
        )}
      </Section>

      <Section title="Picked for your skills" action={<Link href="/explore?mine=1">See all matches</Link>}>
        {!matching.configured ? (
          <div className="grid gap-6 border border-border bg-panel p-6 md:grid-cols-[1fr_auto] md:items-end">
            <div className="flex flex-col gap-4">
              <p className="text-xl font-medium tracking-[-0.02em]">Tell us what you’re good at, and we’ll bring the right problems to you.</p>
              <ol className="grid gap-px border border-border bg-border sm:grid-cols-3">
                {["Pick your domains", "Add your technologies", "Get matched problems here"].map((step, i) => (
                  <li key={step} className="flex flex-col gap-1 bg-panel p-4">
                    <span className="font-mono text-[11px] text-subtle">[{String(i + 1).padStart(2, "0")}]</span>
                    <span className="text-sm">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
            <ButtonLink href="/profile/edit">
              <Sparkles aria-hidden />
              Set up my skills
            </ButtonLink>
          </div>
        ) : matching.items.length === 0 ? (
          <p className="text-sm text-muted">No open problems match your skills right now. Check back soon, or broaden your interests.</p>
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {matching.items.map((p, i) => <Reveal key={p.id} delay={Math.min(i, 8) * 45}><ProblemCard problem={p} signedIn returnTo="/home" now={now} /></Reveal>)}
          </div>
        )}
      </Section>

      {needs.length > 0 && (
        <Section title="Needs a first solution" action={<Link href="/explore?sort=needs">See all</Link>}>
          <div className="grid gap-3 lg:grid-cols-2">
            {needs.map((p, i) => <Reveal key={p.id} delay={Math.min(i, 8) * 45}><ProblemCard problem={p} signedIn returnTo="/home" now={now} morph={false} /></Reveal>)}
          </div>
        </Section>
      )}
    </>
  );
}

/** One numbered instrument tile: animated entrance, hover scan hairline, and roll-up count. */
function Count({ index, delay, label, value, href, alert }: { index: string; delay: number; label: string; value: number; href: string; alert?: boolean }) {
  return (
    <Link
      href={href}
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        "hover-scan-line animate-tile-enter group flex flex-col gap-3 p-4 transition-colors duration-200",
        alert ? "bg-foreground text-background hover:bg-ink" : "bg-panel hover:bg-surface",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn("font-mono text-[10.5px] tracking-[0.14em]", alert ? "text-background/60" : "text-subtle")}>
          [{index}]
        </span>
        <ArrowUpRight
          className={cn(
            "size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
            alert ? "text-accent-glow" : "text-subtle group-hover:text-foreground",
          )}
          aria-hidden
        />
      </div>
      <div className="flex flex-col gap-0.5">
        <CountUp value={value} className="text-3xl font-semibold tracking-[-0.03em] tabular-nums" />
        <span className={cn("text-[13px]", alert ? "text-background/75" : "text-muted")}>{label}</span>
      </div>
    </Link>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <NightSection title={title} action={action}>
      {children}
    </NightSection>
  );
}
