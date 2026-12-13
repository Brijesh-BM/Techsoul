import { Reveal } from "@/components/motion/reveal";
import type { Metadata } from "next";
import { Bell, Compass, FileCheck2, Hammer, Inbox, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ProblemCard } from "@/components/discovery/problem-card";
import { formatDate } from "@/components/problems/problem-overview";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { Alert, Skeleton } from "@/components/ui/states";
import { ProblemStatusBadge, SolutionStatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import { requireUser } from "@/modules/auth/dal";
import { attentionCounts, matchingProblems, ongoingWork, recentlyActive } from "@/modules/dashboard/queries";
import { problemsNeedingFirstSolution } from "@/modules/discovery/search";

export const metadata: Metadata = { title: "Home" };

/** Home dashboard (v1 §5.2, Blueprint D.3). */
export default function HomePage({ searchParams }: PageProps<"/home">) {
  return (
    <div className="flex flex-col gap-10">
      <Suspense fallback={<Skeleton className="h-14 w-80" />}>
        <Greeting searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

async function Greeting({ searchParams }: Pick<PageProps<"/home">, "searchParams">) {
  const [user, params] = await Promise.all([requireUser("/home"), searchParams]);
  const firstName = user.displayName.split(" ")[0];
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={params.welcome === "1" ? `Welcome to Techsoul, ${firstName}` : `Welcome back, ${firstName}`}
        description="Post problems, solve others' problems and build a portfolio of accepted solutions."
        actions={
          <ButtonLink href={`/u/${user.username}`} variant="secondary">
            <UserRound aria-hidden /> View my profile
          </ButtonLink>
        }
      />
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
        <Stat icon={Inbox} label="Solutions to review" value={attention.toReview} href="/my-problems" highlight={attention.toReview > 0} />
        <Stat icon={FileCheck2} label="Changes requested of you" value={attention.changesRequested} href="/my-solutions" highlight={attention.changesRequested > 0} />
        <Stat icon={Hammer} label="Solution drafts" value={attention.drafts} href="/my-solutions" />
        <Stat icon={Bell} label="Unread notifications" value={attention.unread} href="/notifications" highlight={attention.unread > 0} />
      </section>

      <Section title="My ongoing work" action={<Link href="/my-solutions" className="text-[13px] font-medium hover:underline">My Solutions</Link>}>
        {work.length === 0 ? (
          <p className="text-sm text-muted">You’re not working on anything right now. <Link href="/explore?sort=needs" className="font-medium underline underline-offset-2">Find a problem</Link>.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {work.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Link href={`/problems/${w.id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">{w.title}</Link>
                <ProblemStatusBadge status={w.status} />
                {w.solution ? (
                  <Link href={w.solution.status === "DRAFT" ? `/solutions/${w.solution.id}/edit` : `/solutions/${w.solution.id}`} className="inline-flex items-center gap-2 text-[13px]">
                    <SolutionStatusBadge status={w.solution.status} />
                  </Link>
                ) : (
                  <span className="text-[13px] text-muted">No solution yet{w.etaAt ? ` · ETA ${formatDate(w.etaAt)}` : ""}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Matching your skills" icon={Sparkles} action={<Link href="/explore" className="text-[13px] font-medium hover:underline">Explore</Link>}>
        {!matching.configured ? (
          <p className="text-sm text-muted">
            Add your domains and technologies to your <Link href="/profile/edit" className="font-medium underline underline-offset-2">profile</Link> to see problems picked for you.
          </p>
        ) : matching.items.length === 0 ? (
          <p className="text-sm text-muted">No open problems match your skills right now. Check back soon, or broaden your interests.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {matching.items.map((p, i) => <Reveal key={p.id} delay={Math.min(i, 8) * 45}><ProblemCard problem={p} signedIn returnTo="/home" now={now} /></Reveal>)}
          </div>
        )}
      </Section>

      {needs.length > 0 && (
        <Section title="Needs a first solution" action={<Link href="/explore?sort=needs" className="text-[13px] font-medium hover:underline">See all</Link>}>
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

function Stat({ icon: Icon, label, value, href, highlight }: { icon: typeof Inbox; label: string; value: number; href: string; highlight?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-3 rounded-lg border p-4 transition-colors hover:border-border-strong", highlight ? "border-foreground" : "border-border")}>
      <Icon className={cn("size-5", highlight ? "text-foreground" : "text-subtle")} aria-hidden />
      <span className="flex flex-col">
        <span className="text-xl font-semibold tabular-nums">{value}</span>
        <span className="text-[13px] text-muted">{label}</span>
      </span>
    </Link>
  );
}

function Section({ title, icon: Icon, action, children }: { title: string; icon?: typeof Inbox; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-4">
        <SectionTitle className="flex items-center gap-2">
          {Icon && <Icon className="size-4 text-muted" aria-hidden />}
          {title}
        </SectionTitle>
        {action}
      </div>
      {children}
    </section>
  );
}
