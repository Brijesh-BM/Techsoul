import { ArrowRight, ArrowUpRight, Orbit } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type CSSProperties } from "react";
import { HeroConstellation } from "@/components/landing/hero-constellation";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { RotatingWords } from "@/components/motion/rotating-words";
import { Spotlight } from "@/components/motion/spotlight";
import { MiniStarfield } from "@/components/space/mini-starfield";
import { TaxonomyIcon } from "@/components/ui/taxonomy-icon";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Alert, Skeleton } from "@/components/ui/states";
import { getLandingPulse, type PulseProblem } from "@/modules/discovery/space";
import { listActiveDomains } from "@/modules/taxonomy/queries";

const steps = [
  { title: "Post", text: "Describe a real problem with its context, resources and measurable acceptance criteria." },
  { title: "Work", text: "Skilled people join, ask questions and work on it in the tools they already use." },
  { title: "Submit", text: "Solutions arrive as complete packages: explanation, code, models, designs and evidence." },
  { title: "Review", text: "Each solution is checked against your criteria. Request changes or accept the best one." },
  { title: "Resolve", text: "The accepted solution is recorded, and the solver earns reputation and a portfolio entry." },
];

const fields = ["code", "models", "infrastructure", "hardware", "data", "design"];

const STATUS_DOT: Record<string, string> = {
  OPEN: "bg-emerald-500",
  IN_PROGRESS: "bg-sky-500",
  UNDER_REVIEW: "bg-amber-500",
  RESOLVED: "bg-accent",
  STALE: "bg-neutral-400",
  CLOSED: "bg-neutral-300",
};

export default function LandingPage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Suspense fallback={null}>
        <DeletedNotice searchParams={searchParams} />
      </Suspense>

      {/* Hero ------------------------------------------------------- */}
      <section className="relative isolate overflow-hidden">
        <HeroConstellation className="-z-10 [mask-image:radial-gradient(ellipse_75%_70%_at_60%_40%,black,transparent)]" />
        <div className="mx-auto flex max-w-content flex-col items-start gap-7 px-4 pt-20 pb-20 sm:px-6 sm:pt-28 sm:pb-28">
          <div className="animate-fade-up">
            <span className="glass inline-flex items-center gap-2 rounded-full border border-border py-1 pr-3 pl-1 text-xs text-muted shadow-sm">
              <Badge tone="accent">Early build</Badge>
              Every problem gets a star name
              <span className="font-mono text-foreground">· VEGA-7Q4</span>
            </span>
          </div>
          <h1
            className="max-w-4xl animate-fade-up text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.035em] text-foreground sm:text-6xl lg:text-7xl"
            style={{ animationDelay: "80ms" }}
          >
            Where hard technical problems get solved
            <span className="text-accent">.</span>
          </h1>
          <p className="max-w-2xl animate-fade-up text-lg leading-relaxed text-muted sm:text-xl" style={{ animationDelay: "160ms" }}>
            Problems in <RotatingWords words={fields} /> become workspaces. Bring the ones that need real data, real
            hardware and real judgment — and get complete, evidence-backed solutions from people who prove their skill.
          </p>
          <div className="flex animate-fade-up flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
            <ButtonLink href="/signup" size="lg">
              Get started
              <ArrowRight aria-hidden />
            </ButtonLink>
            <ButtonLink href="/explore" size="lg" variant="secondary">
              Explore problems
            </ButtonLink>
            <ButtonLink href="/space" size="lg" variant="ghost">
              <Orbit aria-hidden /> Enter Space
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Live strip + stats ----------------------------------------- */}
      <Suspense fallback={<PulseSkeleton />}>
        <Pulse />
      </Suspense>

      {/* How it works ---------------------------------------------- */}
      <section aria-labelledby="how-it-works" className="relative border-y border-border bg-white/60 backdrop-blur-sm">
        <div className="mx-auto max-w-content px-4 py-20 sm:px-6">
          <Reveal>
            <p className="font-mono text-xs tracking-[0.2em] text-accent uppercase">The path</p>
            <h2 id="how-it-works" className="mt-2 text-3xl font-semibold tracking-[-0.02em]">
              How it works
            </h2>
          </Reveal>
          <Reveal className="relative mt-12">
            {/* The path draws itself as the section scrolls in. */}
            <div aria-hidden className="absolute top-[15px] right-0 left-0 hidden h-px bg-border lg:block">
              <div className="draw-line h-full bg-gradient-to-r from-accent via-accent-glow to-accent/0" />
            </div>
            <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="step-in relative flex flex-col gap-2"
                  style={{ "--step-delay": `${200 + index * 160}ms` } as CSSProperties}
                >
                  <span className="relative z-10 grid size-8 place-items-center rounded-full border border-border bg-white font-mono text-xs shadow-sm">
                    0{index + 1}
                  </span>
                  <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      {/* Domains ----------------------------------------------------- */}
      <section aria-labelledby="domains" className="mx-auto max-w-content px-4 py-20 sm:px-6">
        <Reveal>
          <p className="font-mono text-xs tracking-[0.2em] text-accent uppercase">Domains</p>
          <h2 id="domains" className="mt-2 text-3xl font-semibold tracking-[-0.02em]">
            One workspace, every technical domain
          </h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
            The same problem-solving flow works for code, models, infrastructure, hardware and design.
          </p>
        </Reveal>
        <Suspense fallback={<DomainGridSkeleton />}>
          <DomainGrid />
        </Suspense>
      </section>

      {/* Space teaser ------------------------------------------------ */}
      <section className="px-4 pb-24 sm:px-6">
        <Reveal className="mx-auto max-w-content">
          <Link
            href="/space"
            className="group relative isolate block overflow-hidden rounded-3xl bg-space px-6 py-16 text-white shadow-lift sm:px-12 sm:py-20"
          >
            <MiniStarfield density={0.0005} />
            <div aria-hidden className="absolute -top-24 -right-24 -z-10 size-[28rem] rounded-full bg-[radial-gradient(circle,rgba(127,191,140,0.35),transparent_65%)] blur-2xl transition-transform duration-1000 group-hover:scale-110" />
            <div aria-hidden className="absolute -bottom-40 left-1/3 -z-10 size-[30rem] rounded-full bg-[radial-gradient(circle,rgba(127,214,255,0.14),transparent_65%)] blur-2xl" />
            <div
              aria-hidden
              className="absolute top-1/2 right-10 hidden size-40 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_30%_30%,#b9e3c1,#527d5b_45%,#0b0d10_80%)] shadow-[0_0_80px_rgba(127,191,140,0.35)] transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-110 group-hover:rotate-12 md:block"
            >
              <span className="absolute inset-[-28px] rounded-full border border-white/15 [transform:rotateX(70deg)]" />
            </div>
            <p className="font-mono text-xs tracking-[0.3em] text-accent-glow uppercase">Space</p>
            <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
              Every hard problem is a star. Fly to one.
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/65">
              Browse every open problem as a living star map — clustered by domain, glowing with activity. Pick a star and
              warp straight into its workspace.
            </p>
            <span className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-ink transition-transform duration-300 group-hover:translate-x-1">
              Enter Space <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" aria-hidden />
            </span>
          </Link>
        </Reveal>
      </section>
    </>
  );
}

/** The live strip and totals read the database, so they render at request time. */
async function Pulse() {
  await connection();
  const { strip, stats } = await getLandingPulse();
  const counters = [
    { label: "Public problems", value: stats.problems },
    { label: "Solutions submitted", value: stats.solutions },
    { label: "Problems resolved", value: stats.resolved },
    { label: "Technical domains", value: stats.domains },
  ];
  return (
    <section aria-label="Live on Techsoul" className="flex flex-col gap-10 pb-20">
      {strip.length > 0 && <Marquee items={strip} />}
      <div className="mx-auto grid w-full max-w-content grid-cols-2 gap-4 px-4 sm:grid-cols-4 sm:px-6">
        {counters.map((c, i) => (
          <Reveal key={c.label} delay={i * 80} className="rounded-2xl border border-border bg-white/80 p-6 shadow-sm backdrop-blur-sm">
            <CountUp value={c.value} className="block text-3xl font-semibold tracking-[-0.03em] tabular-nums sm:text-4xl" />
            <span className="mt-1 block text-[13px] text-muted">{c.label}</span>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Marquee({ items }: { items: PulseProblem[] }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 gap-3 pr-3">
      {items.map((p) => (
        <li key={p.id}>
          <Link
            href={`/problems/${p.id}`}
            tabIndex={hidden ? -1 : undefined}
            className="glass flex max-w-[22rem] items-center gap-3 rounded-full border border-border py-2 pr-4 pl-2 text-sm shadow-sm transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-accent-border hover:shadow-glow"
          >
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-2 py-0.5 font-mono text-[10.5px] tracking-wider whitespace-nowrap text-white">
              <span className={`size-1.5 rounded-full ${STATUS_DOT[p.status] ?? "bg-neutral-400"}`} />
              {p.code}
            </span>
            <span className="truncate">{p.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="group relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <div className="flex animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

function PulseSkeleton() {
  return (
    <div className="flex flex-col gap-10 pb-20">
      <div className="flex gap-3 overflow-hidden px-4">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-72 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="mx-auto grid w-full max-w-content grid-cols-2 gap-4 px-4 sm:grid-cols-4 sm:px-6">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    </div>
  );
}

/** Domains are database-driven (v1 §3), so this section renders at request time. */
async function DomainGrid() {
  await connection();
  const domains = await listActiveDomains();
  return (
    <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {domains.map((domain, i) => (
        <Reveal as="li" key={domain.id} delay={Math.min(i, 8) * 60}>
          <Spotlight className="group h-full rounded-xl border border-border bg-white/80 p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-lg border border-border bg-surface transition-colors duration-300 group-hover:border-accent-border group-hover:bg-accent-surface group-hover:text-accent">
                <TaxonomyIcon name={domain.icon} className="size-5 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6" />
              </span>
              {domain.launchStatus === "EARLY_ACCESS" && <Badge tone="outline">Early access</Badge>}
            </div>
            <h3 className="mt-4 text-[15px] font-semibold">{domain.name}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{domain.description}</p>
          </Spotlight>
        </Reveal>
      ))}
    </ul>
  );
}

function DomainGridSkeleton() {
  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-44" />
      ))}
    </div>
  );
}

async function DeletedNotice({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  if ((await searchParams).deleted !== "1") return null;
  return (
    <div className="mx-auto max-w-content px-4 pt-6 sm:px-6">
      <Alert tone="success" title="Your account was deleted">Your personal data has been erased. Thank you for being part of Techsoul.</Alert>
    </div>
  );
}
