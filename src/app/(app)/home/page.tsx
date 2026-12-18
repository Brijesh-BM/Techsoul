import type { Metadata } from "next";
import { ArrowUpRight, Bell, Compass, FileCheck2, Hammer, Inbox, Orbit, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { DayGreeting } from "@/components/dashboard/day-greeting";
import { ProblemCard } from "@/components/discovery/problem-card";
import { Reveal } from "@/components/motion/reveal";
import { formatDate } from "@/components/problems/problem-overview";
import { LifecycleTrack } from "@/components/solutions/lifecycle-track";
import { ButtonLink } from "@/components/ui/button";
import { NightSection } from "@/components/ui/page-header";
import { Alert, Skeleton } from "@/components/ui/states";
import { ProblemStatusBadge, type SolutionStatus } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import { codename } from "@/lib/codename";
import { requireUser } from "@/modules/auth/dal";
import { attentionCounts, matchingProblems, ongoingWork, recentlyActive } from "@/modules/dashboard/queries";
import { problemsNeedingFirstSolution } from "@/modules/discovery/search";

export const metadata: Metadata = { title: "Home" };

const dateFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Home: mission control (v1 §5.2, Blueprint D.3). */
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
      <header className="relative isolate animate-fade-up overflow-hidden rounded-2xl border border-border bg-panel/70 p-6 backdrop-blur-sm sm:p-8">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_90%_at_100%_0%,rgba(127,191,140,0.18),transparent_60%)]" />
        {/* A small static orrery: you (the planet) and the work orbiting you. */}
        <div aria-hidden className="pointer-events-none absolute top-1/2 -right-16 -z-10 hidden size-64 -translate-y-1/2 rounded-full border border-dashed border-border-strong/60 md:block">
          <span className="absolute inset-8 rounded-full border border-border" />
          <span className="absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#c9f3d3,#527d5b_65%)] shadow-[0_0_24px_rgba(127,191,140,0.6)]" />
          <span className="absolute top-6 left-12 size-2 rounded-full bg-foreground" />
          <span className="absolute right-14 bottom-10 size-1.5 rounded-full bg-accent" />
        </div>
        <p className="font-mono text-[11px] tracking-[0.2em] text-subtle uppercase">Mission control · {dateFmt.format(new Date())}</p>
        <h1 className="mt-2 text-[1.9rem] leading-tight font-semibold tracking-[-0.03em] sm:text-4xl">
          <DayGreeting name={firstName} welcome={params.welcome === "1"} />
        </h1>
        <p className="mt-2 max-w-xl text-[15px] text-muted">{line}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <ButtonLink href="/explore?sort=needs" size="sm">
            <Compass aria-hidden /> Find a problem
          </ButtonLink>
          <ButtonLink href="/space" size="sm" variant="secondary">
            <Orbit aria-hidden /> Open Space
          </ButtonLink>
          <ButtonLink href={`/u/${user.username}`} size="sm" variant="ghost">
            <UserRound aria-hidden /> View my profile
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
  const [attention, work, matching, needs, active] = await Promise.all([
    attentionCounts(user.id),
    ongoingWork(user.id),
    matchingProblems(user.id),
    problemsNeedingFirstSolution(user.id, 3),
    recentlyActive(user.id, 4),
  ]);
  const now = new Date();

  return (
    <>
      <section aria-label="Needs your attention" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Instrument n={1} icon={Inbox} label="Solutions to review" value={attention.toReview} href="/my-problems" alert={attention.toReview > 0} delay={0} />
        <Instrument n={2} icon={FileCheck2} label="Changes requested of you" value={attention.changesRequested} href="/my-solutions" alert={attention.changesRequested > 0} delay={60} />
        <Instrument n={3} icon={Hammer} label="Solution drafts" value={attention.drafts} href="/my-solutions" delay={120} />
        <Instrument n={4} icon={Bell} label="Unread notifications" value={attention.unread} href="/notifications" alert={attention.unread > 0} delay={180} />
      </section>

      <Section title="My ongoing work" icon={Hammer} action={<Link href="/my-solutions">My Solutions</Link>}>
        {work.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-strong p-5 text-sm text-muted">
            You’re not working on anything right now.{" "}
            <Link href="/explore?sort=needs" className="font-medium text-foreground underline underline-offset-2">Find a problem</Link> or{" "}
            <Link href="/space" className="font-medium text-foreground underline underline-offset-2">fly through Space</Link>.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {work.map((w, i) => {
              const href = w.solution
                ? w.solution.status === "DRAFT" ? `/solutions/${w.solution.id}/edit` : `/solutions/${w.solution.id}`
                : `/problems/${w.id}`;
              return (
                <Reveal as="li" key={w.id} delay={Math.min(i, 6) * 50}>
                  <div className="group grid gap-4 rounded-xl border border-border bg-panel/80 p-4 backdrop-blur-sm transition-[border-color,box-shadow] duration-300 hover:border-border-strong hover:shadow-lift md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-center">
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

      <Section title="Picked for your skills" icon={Sparkles} action={<Link href="/explore">Explore</Link>}>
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
          <div className="grid gap-3 lg:grid-cols-3">
            {needs.map((p, i) => <Reveal key={p.id} delay={Math.min(i, 8) * 45}><ProblemCard problem={p} signedIn returnTo="/home" now={now} morph={false} /></Reveal>)}
          </div>
        </Section>
      )}

      <Section title="Recently active" icon={Compass}>
        {active.length === 0 ? (
          <p className="text-sm text-muted">No activity yet.</p>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {active.map((p, i) => <Reveal key={p.id} delay={Math.min(i, 8) * 45}><ProblemCard problem={p} signedIn returnTo="/home" now={now} morph={false} /></Reveal>)}
          </div>
        )}
      </Section>
    </>
  );
}

/** A dashboard instrument: quiet when there's nothing to do, dark and lit when something needs you. */
function Instrument({ n, icon: Icon, label, value, href, alert, delay }: { n: number; icon: typeof Inbox; label: string; value: number; href: string; alert?: boolean; delay: number }) {
  return (
    <Reveal delay={delay}>
      <Link
        href={href}
        className={cn(
          "group relative flex h-full flex-col justify-between gap-6 overflow-hidden rounded-xl border p-4 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:shadow-lift",
          alert ? "border-foreground bg-foreground text-background" : "border-border bg-panel/80 backdrop-blur-sm hover:border-border-strong",
        )}
      >
        {alert && <span aria-hidden className="absolute -top-10 -right-10 size-28 rounded-full bg-[radial-gradient(circle,rgba(127,191,140,0.45),transparent_65%)]" />}
        <span aria-hidden className="flex items-center justify-between">
          <span className={cn("flex items-center gap-2 font-mono text-[11px]", alert ? "text-accent-glow" : "text-subtle")}>
            [{String(n).padStart(2, "0")}]
            <Icon className="size-3.5" />
          </span>
          <span className={cn("font-mono text-[10px] tracking-[0.18em] uppercase", alert ? "text-accent-glow" : "text-subtle")}>
            {alert ? "Action needed" : value === 0 ? "Clear" : "Open"}
          </span>
        </span>
        <span className="flex flex-col">
          <span className="text-3xl font-semibold tracking-[-0.03em] tabular-nums">{value}</span>
          <span className={cn("text-[13px]", alert ? "text-background/70" : "text-muted")}>{label}</span>
        </span>
      </Link>
    </Reveal>
  );
}

function Section({ title, action, children }: { title: string; icon?: typeof Inbox; action?: ReactNode; children: ReactNode }) {
  return (
    <NightSection title={title} action={action}>
      {children}
    </NightSection>
  );
}
