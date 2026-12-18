import Link from "next/link";
import { connection } from "next/server";
import { type CSSProperties, Suspense } from "react";
import { HeroConstellation } from "@/components/landing/hero-constellation";
import { CompareTable } from "@/components/landing/compare-table";
import { SolveStory } from "@/components/landing/solve-story";
import { CountUp } from "@/components/motion/count-up";
import { InView } from "@/components/motion/in-view";
import { Reveal } from "@/components/motion/reveal";
import { BracketLink } from "@/components/night/bracket-link";
import { Eyebrow } from "@/components/night/eyebrow";
import { FaqList } from "@/components/night/faq-list";
import { LineArt } from "@/components/night/line-art";
import { SplitHeading } from "@/components/night/split-heading";
import { MiniStarfield } from "@/components/space/mini-starfield";
import { Alert, Skeleton } from "@/components/ui/states";
import { FAQ_PREVIEW } from "@/content/faq";
import { getLandingPulse, type PulseProblem } from "@/modules/discovery/space";
import { listActiveDomains } from "@/modules/taxonomy/queries";

const STATUS_DOT: Record<string, string> = {
  OPEN: "bg-emerald-400",
  IN_PROGRESS: "bg-sky-400",
  UNDER_REVIEW: "bg-amber-400",
  RESOLVED: "bg-accent",
  STALE: "bg-neutral-500",
  CLOSED: "bg-neutral-600",
};

const WHY = [
  {
    title: "A clear definition of solved",
    body: "Every problem ships with acceptance criteria. Solvers know exactly what done means before they start, and owners judge against the same list.",
  },
  {
    title: "Evidence, not promises",
    body: "Solutions arrive with logs, benchmarks, screenshots and reproducible steps attached to each criterion, so review is a check, not a guess.",
  },
  {
    title: "Real-world problems welcome",
    body: "Hardware, private data, production systems. The problems that need real judgment are the ones Techsoul is built around. Uploaded code is never run here.",
  },
  {
    title: "A portfolio that proves skill",
    body: "Every accepted solution is public proof of work, tied to a real problem and the criteria it met.",
  },
];

const SPEC_LABELS = ["Public problems", "Solutions submitted", "Problems resolved", "Technical domains"] as const;

export default function LandingPage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Suspense fallback={null}>
        <DeletedNotice searchParams={searchParams} />
      </Suspense>

      {/* Hero: the full first screen, under the fixed header ---------- */}
      <section aria-label="Techsoul" className="relative isolate -mt-20 flex min-h-dvh flex-col overflow-hidden border-b border-border">
        <HeroConstellation className="-z-10 [mask-image:radial-gradient(ellipse_80%_75%_at_65%_45%,black,transparent)]" />
        <div aria-hidden className="absolute -top-40 right-[-10%] -z-20 size-[46rem] rounded-full bg-[radial-gradient(circle,rgb(82_125_91/0.22),transparent_65%)]" />
        <div className="mx-auto flex w-full max-w-content flex-1 flex-col justify-end gap-10 px-6 pt-32 pb-12 sm:px-10">
          <Eyebrow className="animate-fade-up">Technical problem solving</Eyebrow>
          <SplitHeading
            as="h1"
            text="Where hard technical problems get solved."
            step={70}
            className="max-w-5xl text-[3.1rem] leading-[0.95] font-medium tracking-[-0.055em] sm:text-7xl lg:text-[6.5rem]"
          />
          <div className="grid gap-8 border-t border-border pt-8 md:grid-cols-[1fr_auto] md:items-end">
            <p className="max-w-xl animate-fade-up text-lg leading-snug text-muted sm:text-xl" style={{ animationDelay: "500ms" }}>
              Bring problems that need real data, real hardware and real judgment. Get complete, evidence-backed solutions
              from people who prove their skill.
            </p>
            <div className="flex animate-fade-up flex-wrap gap-3" style={{ animationDelay: "650ms" }}>
              <BracketLink href="/signup" tone="solid">
                Get started
              </BracketLink>
              <BracketLink href="/explore">Explore problems</BracketLink>
            </div>
          </div>
        </div>
      </section>

      {/* Mission statement -------------------------------------------- */}
      <section aria-label="Our mission" className="border-b border-border">
        <div className="mx-auto grid max-w-content gap-10 px-6 py-24 sm:px-10 md:grid-cols-[14rem_1fr] md:py-32">
          <Eyebrow>Our mission</Eyebrow>
          <SplitHeading
            text="Every problem gets a star name, a clear definition of solved, and a workspace where the right person can reach it."
            step={28}
            className="text-3xl leading-[1.08] font-medium tracking-[-0.04em] sm:text-5xl"
          />
        </div>
      </section>

      {/* Live: marquee + spec sheet ------------------------------------ */}
      <Suspense fallback={<PulseSkeleton />}>
        <Pulse />
      </Suspense>

      {/* Why: numbered rows ------------------------------------------- */}
      <section aria-label="Why Techsoul" className="border-b border-border">
        <div className="mx-auto max-w-content px-6 pt-24 sm:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SplitHeading text="Built for problems that need proof" className="max-w-2xl text-4xl leading-none font-medium tracking-[-0.045em] sm:text-5xl" />
            <Eyebrow align="right">Why Techsoul</Eyebrow>
          </div>
          <ol className="mt-16">
            {WHY.map((row, i) => (
              <InView
                as="li"
                key={row.title}
                className="group grid gap-3 border-t border-border py-8 transition-colors duration-300 hover:border-border-strong md:grid-cols-[6rem_1fr_1.2fr] md:gap-10"
              >
                <span className="font-mono text-[13px] text-subtle transition-colors duration-300 group-hover:text-accent">[{String(i + 1).padStart(2, "0")}]</span>
                <h3 className="text-2xl leading-tight font-medium tracking-[-0.03em] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1.5">{row.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted">{row.body}</p>
              </InView>
            ))}
          </ol>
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

      {/* Domains: line-art cards --------------------------------------- */}
      <section aria-label="Domains" className="border-b border-border">
        <div className="mx-auto max-w-content px-6 py-24 sm:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SplitHeading text="One workspace, every technical domain" className="max-w-2xl text-4xl leading-none font-medium tracking-[-0.045em] sm:text-5xl" />
            <Eyebrow align="right">Domains</Eyebrow>
          </div>
          <Suspense fallback={<DomainGridSkeleton />}>
            <DomainGrid />
          </Suspense>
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

      {/* Space ------------------------------------------------------- */}
      <section aria-label="Space" className="theme-night relative isolate overflow-hidden bg-background text-foreground">
        <MiniStarfield density={0.0005} />
        <div aria-hidden className="absolute top-1/2 left-1/2 -z-10 size-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(82_125_91/0.25),transparent_60%)]" />
        <div className="relative mx-auto flex max-w-content flex-col items-center gap-8 px-6 py-32 text-center sm:px-10 md:py-44">
          <Eyebrow align="center">Space</Eyebrow>
          <SplitHeading
            text="Every hard problem is a star. Fly to one."
            step={60}
            className="max-w-4xl text-5xl leading-[0.95] font-medium tracking-[-0.055em] sm:text-7xl"
          />
          <p className="max-w-lg text-[15px] leading-relaxed text-muted">
            Browse every open problem as a living star map, clustered by domain and glowing with activity. Pick a star and
            warp straight into its workspace.
          </p>
          <BracketLink href="/space" tone="solid">
            Enter Space
          </BracketLink>
        </div>
      </section>
    </>
  );
}

/** The live strip and totals read the database, so they render at request time. */
async function Pulse() {
  await connection();
  const { strip, stats } = await getLandingPulse();
  const values = [stats.problems, stats.solutions, stats.resolved, stats.domains];
  return (
    <section aria-label="Live on Techsoul" className="border-b border-border">
      {strip.length > 0 && (
        <div className="border-b border-border py-5">
          <Marquee items={strip} />
        </div>
      )}
      <div className="mx-auto grid max-w-content gap-10 px-6 py-20 sm:px-10 md:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Eyebrow>Live on Techsoul</Eyebrow>
          <p className="max-w-sm text-[15px] leading-relaxed text-muted">
            Problems, solutions and resolutions as they stand right now. Numbers update as the community works.
          </p>
        </div>
        <dl className="flex flex-col">
          {SPEC_LABELS.map((label, i) => (
            <Reveal key={label} delay={i * 70} className="flex items-baseline justify-between gap-6 border-t border-border py-4 last:border-b">
              <dt className="font-mono text-[12px] tracking-[0.08em] text-muted uppercase">{label}</dt>
              <dd>
                <CountUp value={values[i]} className="text-4xl font-medium tracking-[-0.04em] tabular-nums sm:text-5xl" />
              </dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Marquee({ items }: { items: PulseProblem[] }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((p) => (
        <li key={p.id} className="flex items-center">
          <Link
            href={`/problems/${p.id}`}
            tabIndex={hidden ? -1 : undefined}
            className="flex max-w-[26rem] items-center gap-3 px-6 text-sm text-muted transition-colors duration-300 hover:text-foreground"
          >
            <span className="inline-flex shrink-0 items-center gap-2 font-mono text-[12px] tracking-[0.08em] whitespace-nowrap text-foreground">
              <span className={`size-1.5 rounded-full ${STATUS_DOT[p.status] ?? "bg-neutral-500"}`} />[{p.code}]
            </span>
            <span className="truncate">{p.title}</span>
          </Link>
          <span aria-hidden className="h-4 w-px bg-border-strong" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="group relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
      <div className="flex animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

function PulseSkeleton() {
  return (
    <div className="border-b border-border">
      <div className="mx-auto grid max-w-content gap-10 px-6 py-20 sm:px-10 md:grid-cols-2">
        <Skeleton className="h-24" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}

/** Domains are database-driven (v1 §3), so this section renders at request time. */
async function DomainGrid() {
  await connection();
  const domains = await listActiveDomains();
  return (
    <ul className="mt-16 grid border-t border-l border-border sm:grid-cols-2 lg:grid-cols-4">
      {domains.map((domain, i) => (
        <InView
          as="li"
          key={domain.id}
          className="group flex flex-col border-r border-b border-border p-6 transition-colors duration-500 hover:bg-surface"
        >
          <div className="aspect-square w-full p-6 text-foreground/80 transition-colors duration-500 group-hover:text-accent">
            <LineArt slug={domain.slug} className="size-full" style={{ "--d": `${Math.min(i, 8) * 90}ms` } as CSSProperties} />
          </div>
          <p className="mt-4 flex items-center justify-between font-mono text-[12px] tracking-[0.08em] text-subtle uppercase">
            <span>[{String(i + 1).padStart(2, "0")}]</span>
            {domain.launchStatus === "EARLY_ACCESS" && <span className="text-accent">Early access</span>}
          </p>
          <h3 className="mt-2 text-xl font-medium tracking-[-0.03em]">{domain.name}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{domain.description}</p>
        </InView>
      ))}
    </ul>
  );
}

function DomainGridSkeleton() {
  return (
    <div className="mt-16 grid gap-px sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-96 rounded-none" />
      ))}
    </div>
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
