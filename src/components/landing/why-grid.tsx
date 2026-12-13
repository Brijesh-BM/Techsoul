import { ArrowUpRight, Award, Check, FileCode2, Lock, Orbit, Scale } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/cn";

/**
 * Why Techsoul: each tile states one guarantee of the platform and illustrates it with a small
 * interaction that only plays on hover (nothing animates while idle).
 */
export function WhyGrid() {
  return (
    <div className="grid auto-rows-[minmax(13rem,auto)] gap-4 md:grid-cols-6">
      {/* 1. Criteria first */}
      <Tile className="md:col-span-3" delay={0} icon={Check} kicker="Criteria first" title="“Solved” is defined before anyone starts" text="Every problem lists measurable acceptance criteria, so solvers know the finish line and creators get what they asked for.">
        <ul className="mt-auto flex flex-col gap-1.5">
          {["Handles 10k concurrent sockets", "Memory flat over 24 h", "No API changes"].map((c, i) => (
            <li key={c} className="flex items-center gap-2 text-[13px] text-muted">
              <span
                className="grid size-4 place-items-center rounded-[4px] border border-border-strong bg-white transition-colors duration-300 group-hover:border-success group-hover:bg-success"
                style={{ transitionDelay: `${i * 140}ms` }}
              >
                <Check className="size-3 scale-0 text-white transition-transform duration-300 group-hover:scale-100" strokeWidth={3} style={{ transitionDelay: `${i * 140}ms` }} />
              </span>
              {c}
            </li>
          ))}
        </ul>
      </Tile>

      {/* 2. Evidence */}
      <Tile className="md:col-span-3" delay={80} icon={Scale} kicker="Evidence, not opinions" title="Every criterion is checked against proof" text="Reviews go criterion by criterion, each backed by a benchmark, a test run, a notebook or a screenshot.">
        <div className="mt-auto flex flex-col gap-2">
          {[
            ["Latency under 200 ms", "k6-report.html"],
            ["Accuracy ≥ 92 %", "eval.ipynb"],
          ].map(([c, e], i) => (
            <div key={c} className="flex items-center gap-2 text-[13px]">
              <span className="flex-1 truncate text-muted">{c}</span>
              <span className="h-px w-8 origin-left scale-x-0 bg-border-strong transition-transform duration-500 group-hover:scale-x-100" style={{ transitionDelay: `${i * 150}ms` }} />
              <span
                className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[11px] opacity-40 transition-all duration-500 group-hover:border-success/40 group-hover:bg-success/10 group-hover:text-success group-hover:opacity-100"
                style={{ transitionDelay: `${150 + i * 150}ms` }}
              >
                {e}
              </span>
            </div>
          ))}
        </div>
      </Tile>

      {/* 3. Safety */}
      <Tile className="md:col-span-2" delay={0} icon={Lock} kicker="Safe by design" title="Uploaded code is stored, never run" text="Solutions are files to read and download. Nothing you upload is executed on Techsoul.">
        <div className="relative mt-auto flex items-center justify-center py-2">
          <span className="relative inline-flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 font-mono text-[12px] shadow-sm">
            <FileCode2 className="size-4 text-muted" aria-hidden /> fix.patch
            <span className="absolute inset-0 grid place-items-center rounded-lg bg-ink/85 font-sans text-[11px] font-medium text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <span className="inline-flex items-center gap-1.5"><Lock className="size-3" aria-hidden /> Never executed</span>
            </span>
          </span>
        </div>
      </Tile>

      {/* 4. Reputation */}
      <Tile className="md:col-span-2" delay={80} icon={Award} kicker="Proof of skill" title="Accepted work becomes a portfolio" text="Accepted solutions earn reputation and a public portfolio entry with the evidence attached.">
        <div className="relative mt-auto h-20">
          {FAN.map((pose, i) => (
            <span
              key={i}
              className={cn("absolute bottom-0 left-1/2 h-16 w-28 rounded-lg border border-border bg-white shadow-sm transition-transform duration-500 ease-[var(--ease-out-expo)]", pose)}
            >
              <span className="absolute top-2 left-2 h-1.5 w-12 rounded bg-border" />
              <span className="absolute top-5 left-2 h-1.5 w-16 rounded bg-surface-hover" />
              <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded bg-success/10 px-1.5 py-px font-mono text-[9px] text-success">ACCEPTED</span>
            </span>
          ))}
        </div>
      </Tile>

      {/* 5. Space */}
      <Reveal delay={160} className="md:col-span-2">
        <Link
          href="/space"
          className="group relative isolate flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-space p-6 text-white shadow-lift"
          style={{
            backgroundImage:
              "radial-gradient(1px 1px at 20% 30%,#fff,transparent 60%),radial-gradient(1px 1px at 70% 20%,rgba(255,255,255,.6),transparent 60%),radial-gradient(1.5px 1.5px at 45% 75%,rgba(255,255,255,.7),transparent 60%),radial-gradient(1px 1px at 85% 60%,rgba(255,255,255,.5),transparent 60%),radial-gradient(70% 80% at 100% 0%,rgba(127,191,140,.25),transparent 60%)",
          }}
        >
          <span className="flex items-center justify-between">
            <Orbit className="size-5 text-accent-glow" aria-hidden />
            <ArrowUpRight className="size-5 text-white/50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" aria-hidden />
          </span>
          <span className="flex flex-col gap-1">
            <span className="font-mono text-[10.5px] tracking-[0.22em] text-accent-glow uppercase">Space</span>
            <span className="text-lg leading-snug font-semibold">Every problem is a star. Fly to one.</span>
          </span>
        </Link>
      </Reveal>
    </div>
  );
}

/** Three portfolio cards: stacked at rest, fanned out on hover. */
const FAN = [
  "z-0 -translate-x-1/2 -rotate-6 group-hover:-translate-x-[120%] group-hover:-rotate-12",
  "z-0 -translate-x-1/2 rotate-6 group-hover:translate-x-[20%] group-hover:rotate-12",
  "z-10 -translate-x-1/2 group-hover:-translate-y-2",
];

function Tile({
  className,
  delay,
  icon: Icon,
  kicker,
  title,
  text,
  children,
}: {
  className?: string;
  delay: number;
  icon: typeof Check;
  kicker: string;
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <Reveal delay={delay} className={className}>
      <div className="group flex h-full flex-col gap-4 rounded-2xl border border-border bg-white/80 p-6 backdrop-blur-sm transition-[border-color,box-shadow] duration-300 hover:border-border-strong hover:shadow-lift">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-2 font-mono text-[10.5px] tracking-[0.2em] text-accent uppercase">
            <Icon className="size-3.5" aria-hidden /> {kicker}
          </span>
          <h3 className={cn("text-lg leading-snug font-semibold tracking-[-0.01em]")}>{title}</h3>
          <p className="max-w-md text-sm leading-relaxed text-muted">{text}</p>
        </div>
        {children}
      </div>
    </Reveal>
  );
}
