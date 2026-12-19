import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProblemCard } from "@/components/discovery/problem-card";
import { HeroConstellation } from "@/components/landing/hero-constellation";
import { CompareTable } from "@/components/landing/compare-table";
import { SolveStory } from "@/components/landing/solve-story";
import { BracketLink } from "@/components/night/bracket-link";
import { CardGlowLayer } from "@/components/motion/card-glow";
import { Eyebrow } from "@/components/night/eyebrow";
import { FaqList } from "@/components/night/faq-list";
import { SplitHeading } from "@/components/night/split-heading";
import { Alert, Skeleton } from "@/components/ui/states";
import { DotMorphShowcase } from "@/components/ui/dot-morph";
import { FAQ_PREVIEW } from "@/content/faq";
import { getCurrentUser } from "@/modules/auth/dal";
import { problemsNeedingFirstSolution } from "@/modules/discovery/search";
import { listActiveDomains } from "@/modules/taxonomy/queries";
import { LEVELS } from "@/modules/verification/rules";

/** The two reasons someone arrives, each with its own next step. */
const PATHS = [
  {
    eyebrow: "Solve",
    title: "Prove what you can build",
    body: "Pick a real software or AI/ML problem with clear acceptance criteria. Attach evidence, have it checked, and keep the record on your profile.",
    action: { href: "/explore", label: "Find a problem" },
  },
  {
    eyebrow: "Get help",
    title: "Get a fix you can check",
    body: "Post what is broken and say what “solved” means. Solutions come back with evidence, and you review them against your own list.",
    action: { href: "/problems/new", label: "Post a problem" },
  },
];

export default function LandingPage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Suspense fallback={null}>
        <DeletedNotice searchParams={searchParams} />
      </Suspense>

      {/* Hero: what this is, and which way to go --------------------- */}
      <section aria-label="Techsoul" className="relative isolate -mt-20 overflow-hidden border-b border-border">
        <div
          aria-hidden
          className="animate-aura-drift pointer-events-none absolute -inset-12 -z-20 bg-[radial-gradient(ellipse_60%_45%_at_20%_15%,rgb(127_191_140/0.12),transparent_65%),radial-gradient(ellipse_55%_45%_at_80%_20%,rgb(255_255_255/0.06),transparent_65%)]"
        />
        <HeroConstellation className="-z-10 [mask-image:radial-gradient(ellipse_80%_75%_at_75%_30%,black,transparent)]" />
        <div className="mx-auto flex max-w-content flex-col gap-10 px-6 pt-40 pb-14 sm:px-10">
          <SplitHeading
            as="h1"
            text="Real engineering problems. Proof you solved them."
            step={60}
            className="max-w-4xl text-[2.8rem] leading-[0.98] font-medium tracking-[-0.05em] sm:text-7xl"
          />
          <div className="grid border-t border-l border-border md:grid-cols-2">
            {PATHS.map((path, i) => (
              <div
                key={path.eyebrow}
                className="card-glow hover-scan-line group flex flex-col items-start gap-4 border-r border-b border-border bg-background/85 p-6 hover:bg-panel sm:p-8"
              >
                <CardGlowLayer />
                <p className="relative flex items-center gap-2 font-mono text-[12px] tracking-[0.08em] text-subtle uppercase">
                  <span
                    aria-hidden
                    className={i === 0 ? "size-1.5 rounded-full bg-accent" : "size-1.5 rounded-full bg-border-strong transition-colors group-hover:bg-foreground"}
                  />
                  {path.eyebrow}
                </p>
                <h2 className="text-2xl font-medium tracking-[-0.03em]">{path.title}</h2>
                <p className="max-w-md text-[15px] leading-relaxed text-muted">{path.body}</p>
                <BracketLink href={path.action.href} tone={i === 0 ? "solid" : "line"} className="mt-auto">
                  {path.action.label}
                </BracketLink>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Real problems, before any explanation ----------------------- */}
      <Suspense fallback={<ExamplesSkeleton />}>
        <Examples />
      </Suspense>

      {/* What proof means here --------------------------------------- */}
      <section aria-label="How proof works" className="border-b border-border">
        <div className="mx-auto max-w-content px-6 py-24 sm:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SplitHeading text="You can see how far each answer was checked" className="max-w-3xl text-4xl leading-none font-medium tracking-[-0.045em] sm:text-5xl" />
            <Eyebrow align="right">Proof</Eyebrow>
          </div>
          <ol className="mt-12 grid border-t border-l border-border sm:grid-cols-2 lg:grid-cols-5">
            {LEVELS.map((level, i) => (
              <li key={level.name} className="flex flex-col gap-3 border-r border-b border-border p-5">
                <span className="font-mono text-[12px] text-subtle">Level {i}</span>
                <h3 className="text-lg font-medium tracking-[-0.02em]">{level.name}</h3>
                <p className="text-sm leading-relaxed text-muted">{level.meaning}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[13px] text-muted">
            Practice challenges can be verified automatically by the isolated Techsoul runner (when enabled) against canonical read-only tests. Open-ended community problems are human-reviewed.
          </p>
        </div>
      </section>

      {/* How it works ------------------------------------------------- */}
      <section aria-label="How it works" className="border-b border-border">
        <div className="mx-auto max-w-content px-6 pt-24 pb-16 sm:px-10">
          <div className="grid gap-6 md:grid-cols-[14rem_1fr]">
            <Eyebrow>How it works</Eyebrow>
            <div>
              <SplitHeading text="Watch one problem get solved" className="text-4xl leading-none font-medium tracking-[-0.045em] sm:text-5xl" />
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted">
                Scroll through one problem’s whole life, from a clear definition of “solved” to an accepted, evidence-backed solution.
              </p>
            </div>
          </div>
          <div className="mt-14">
            <SolveStory />
          </div>
        </div>
      </section>

      {/* Compared with the alternatives ------------------------------- */}
      <section aria-label="How Techsoul compares" className="border-b border-border">
        <div className="mx-auto max-w-content px-6 py-24 sm:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SplitHeading text="Why not just ask AI, a forum, or hire someone?" className="max-w-3xl text-4xl leading-none font-medium tracking-[-0.045em] sm:text-5xl" />
            <Eyebrow align="right">Compared</Eyebrow>
          </div>
          <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-muted">
            Each is great for something. None of them is built for a hard problem where you need proof that the fix works in your setup.
          </p>
          <div className="mt-12">
            <CompareTable />
          </div>
        </div>
      </section>

      {/* Domains ----------------------------------------------------- */}
      <section aria-label="Domains" className="border-b border-border">
        <div className="mx-auto grid max-w-content gap-8 px-6 py-20 sm:px-10 md:grid-cols-[14rem_1fr]">
          <Eyebrow>Domains</Eyebrow>
          <div className="flex flex-col gap-6">
            <p className="max-w-xl text-[15px] leading-relaxed text-muted">We are starting with software engineering and AI/ML. Problems from other technical fields are welcome too.</p>
            <Suspense fallback={<Skeleton className="h-24 rounded-none" />}>
              <Domains />
            </Suspense>
          </div>
        </div>
      </section>

      {/* FAQ preview ------------------------------------------------ */}
      <section aria-label="Questions" className="border-b border-border">
        <div className="mx-auto grid max-w-content gap-10 px-6 py-24 sm:px-10 md:grid-cols-[14rem_1fr]">
          <div className="flex flex-col gap-6">
            <Eyebrow>Questions</Eyebrow>
          </div>
          <div className="flex flex-col gap-10">
            <SplitHeading text="The questions everyone asks" className="text-4xl leading-none font-medium tracking-[-0.045em] sm:text-5xl" />
            <FaqList items={FAQ_PREVIEW} />
            <div className="flex flex-wrap gap-3">
              <BracketLink href="/faq">All questions</BracketLink>
              <BracketLink href="/for-teams">Techsoul for teams</BracketLink>
            </div>
          </div>
        </div>
      </section>

      {/* Closing conversion CTA band (cta.gallery-inspired) ----------- */}
      <section aria-label="Get started" className="theme-night relative overflow-hidden border-b border-border bg-background text-foreground">
        <div
          aria-hidden
          className="animate-aura-drift pointer-events-none absolute -inset-12 bg-[radial-gradient(ellipse_60%_60%_at_80%_50%,rgb(127_191_140/0.16),transparent_70%)]"
        />
        <div className="relative mx-auto flex max-w-content flex-col gap-12 px-6 py-20 sm:px-10">
          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
            <div className="flex max-w-2xl flex-col gap-4">
              <Eyebrow>Start today</Eyebrow>
              <SplitHeading
                text="Stop claiming skills. Start proving them."
                className="text-4xl leading-none font-medium tracking-[-0.045em] sm:text-5xl"
              />
              <p className="max-w-xl text-[15px] leading-relaxed text-muted">
                Pick from 21 zero-dependency software and AI/ML debugging challenges, submit your fix, and earn a live embeddable proof badge for your GitHub README.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <BracketLink href="/explore" tone="solid">Explore challenges</BracketLink>
              <BracketLink href="/problems/new">Post a problem</BracketLink>
            </div>
          </div>
          <DotMorphShowcase />
        </div>
      </section>

      {/* Space: the optional way to browse --------------------------- */}
      <section aria-label="Space">
        <div className="mx-auto flex max-w-content flex-col items-start gap-6 px-6 py-14 sm:px-10 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2">
            <Eyebrow>Space</Eyebrow>
            <p className="max-w-lg text-sm leading-relaxed text-muted">Prefer to wander? Browse open problems as a star map, clustered by domain.</p>
          </div>
          <BracketLink href="/space">Enter Space</BracketLink>
        </div>
      </section>
    </>
  );
}

/** Open problems nobody has solved yet. Nothing is shown until there are some. */
async function Examples() {
  await connection();
  const user = await getCurrentUser();
  const problems = await problemsNeedingFirstSolution(user?.id ?? null, 3);
  if (problems.length === 0) return null;
  const now = new Date();
  return (
    <section aria-label="Open problems" className="border-b border-border">
      <div className="mx-auto flex max-w-content flex-col gap-8 px-6 py-20 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SplitHeading text="Waiting for a first solution" className="text-3xl leading-none font-medium tracking-[-0.045em] sm:text-4xl" />
          <Link href="/explore" className="font-mono text-[12px] tracking-[0.08em] text-muted uppercase hover:text-foreground">
            All problems
          </Link>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          {problems.map((p) => (
            <ProblemCard key={p.id} problem={p} signedIn={Boolean(user)} returnTo="/" now={now} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ExamplesSkeleton() {
  return (
    <div className="border-b border-border">
      <div className="mx-auto grid max-w-content gap-3 px-6 py-20 sm:px-10 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-72 rounded-none" />)}
      </div>
    </div>
  );
}

/** Domains are database-driven (v1 §3), so this renders at request time. */
async function Domains() {
  await connection();
  const domains = await listActiveDomains();
  return (
    <ul className="flex flex-wrap gap-2">
      {domains.map((domain) => (
        <li key={domain.id}>
          <Link href={`/explore?domain=${domain.slug}`} className="inline-flex gap-2 border border-border px-3 py-2 text-sm hover:border-foreground">
            {domain.name}
            {domain.launchStatus === "EARLY_ACCESS" && <span className="text-accent">Early access</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function DeletedNotice({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  if ((await searchParams).deleted !== "1") return null;
  return (
    <div className="fixed inset-x-0 top-24 z-40 mx-auto max-w-content px-6 sm:px-10">
      <Alert tone="success" title="Your account was deleted">Your personal data has been erased. Thank you for being part of Techsoul.</Alert>
    </div>
  );
}
