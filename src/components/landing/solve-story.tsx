"use client";

import { Check, FileCode2, FileImage, FileSpreadsheet, FileText, MessageSquare, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const CHAPTERS = [
  {
    key: "post",
    title: "Post",
    text: "Describe a real problem with its context, resources and measurable acceptance criteria. “Solved” is defined before anyone starts.",
  },
  {
    key: "work",
    title: "Work",
    text: "Skilled people join, ask clarifying questions in the open, and work on it in the tools they already use.",
  },
  {
    key: "submit",
    title: "Submit",
    text: "Solutions arrive as complete packages: an explanation, code, models, designs and the evidence behind them.",
  },
  {
    key: "review",
    title: "Review",
    text: "Each solution is checked against your criteria, one by one, with evidence. Request changes or accept the best one.",
  },
  {
    key: "resolve",
    title: "Resolve",
    text: "The accepted solution is recorded, and the solver earns reputation and a portfolio entry they can prove.",
  },
] as const;

const CRITERIA = [
  { text: "p99 consumer lag stays under 5 s during the 02:00 batch", evidence: "grafana.png" },
  { text: "No duplicate or lost messages across a rebalance", evidence: "replay-test.log" },
  { text: "Throughput at least 40k msg/s on the current cluster", evidence: "benchmark.csv" },
  { text: "Rollout plan with a one-step rollback", evidence: "explanation.md" },
];

const FILES = [
  { name: "explanation.md", icon: FileText },
  { name: "consumer-config.patch", icon: FileCode2 },
  { name: "benchmark.csv", icon: FileSpreadsheet },
  { name: "grafana.png", icon: FileImage },
];

const SOLVERS = [
  { initials: "MK", tone: "bg-foreground text-background" },
  { initials: "RS", tone: "bg-accent text-background" },
  { initials: "LT", tone: "bg-surface-hover text-foreground" },
];

/**
 * The landing page's "how it works" as a story: one example problem, pinned beside the text, plays
 * out its whole lifecycle as the visitor scrolls through the five stages.
 */
export function SolveStory() {
  const [stage, setStage] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    // The stage is the last chapter whose top has passed 40% of the viewport. Reading the scroll
    // position (instead of waiting for crossings) keeps it right after a reload or a jump.
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let next = 0;
      refs.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= line) next = i;
      });
      setStage(next);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const checked = stage >= 3 ? CRITERIA.length : 0;

  return (
    <div className="relative grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
      {/* Chapters */}
      <ol className="relative lg:order-1">
        <span aria-hidden className="absolute top-3 bottom-3 left-[15px] w-px bg-border" />
        <span
          aria-hidden
          className="absolute top-3 left-[15px] w-px origin-top bg-gradient-to-b from-foreground to-accent transition-[height] duration-700 ease-[var(--ease-out-expo)] motion-reduce:transition-none"
          style={{ height: `calc(${(stage / (CHAPTERS.length - 1)) * 100}% - 24px)` }}
        />
        {CHAPTERS.map((c, i) => (
          <li
            key={c.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-stage={i}
            className={cn("relative flex min-h-[46vh] gap-5 py-3 lg:min-h-[62vh]", i === CHAPTERS.length - 1 && "lg:min-h-[85vh]")}
          >
            <span
              className={cn(
                "relative z-10 grid size-8 shrink-0 place-items-center rounded-full border font-mono text-xs transition-all duration-500",
                i < stage && "border-foreground bg-foreground text-background",
                i === stage && "scale-110 border-accent bg-panel text-accent shadow-glow",
                i > stage && "border-border bg-panel text-subtle",
              )}
            >
              {i < stage ? <Check className="size-3.5" aria-hidden /> : `0${i + 1}`}
            </span>
            <div className={cn("flex flex-col gap-2 pt-1 transition-opacity duration-500", i === stage ? "opacity-100" : "opacity-45")}>
              <h3 className="text-2xl font-semibold tracking-[-0.02em]">{c.title}</h3>
              <p className="max-w-md text-[15px] leading-relaxed text-muted">{c.text}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* The pinned example */}
      {/* Phones: pinned to the bottom under the text. Desktop: pinned beside it. */}
      <div className="sticky bottom-3 z-10 self-end lg:static lg:order-2 lg:self-auto">
        <div className="max-lg:max-h-[40vh] max-lg:overflow-hidden max-lg:rounded-2xl max-lg:shadow-lift lg:sticky lg:top-28">
          <p className="mb-2 hidden font-mono text-[10.5px] tracking-[0.2em] text-subtle uppercase lg:block">An example problem</p>
          <div
            aria-hidden
            className="relative overflow-hidden rounded-2xl border border-border bg-panel shadow-lift"
          >
            <span
              className={cn(
                "absolute inset-y-0 left-0 w-1 transition-colors duration-700",
                stage >= 4 ? "bg-success" : stage >= 3 ? "bg-foreground/50" : stage >= 1 ? "bg-foreground" : "bg-accent",
              )}
            />
            <div className="flex flex-col gap-4 p-5 pl-6 sm:p-6 sm:pl-7">
              {/* Header */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className="rounded bg-foreground px-1.5 py-0.5 font-mono text-[10.5px] tracking-wider text-background">LYRA-K4P</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 font-medium text-foreground">
                  <span
                    className={cn(
                      "size-1.5 rounded-full transition-colors duration-500",
                      stage >= 4 ? "bg-success" : stage >= 3 ? "bg-foreground/60" : stage >= 1 ? "bg-foreground" : "bg-accent",
                    )}
                  />
                  {["Open", "In progress", "In progress", "Under review", "Resolved"][stage]}
                </span>
                <span>Data Engineering · Performance</span>
              </div>
              <p className="text-lg leading-snug font-semibold tracking-[-0.01em]">Kafka consumer lag spikes every night at 02:00</p>

              {/* Work: solvers + a question */}
              <div className={cn("grid transition-[grid-template-rows,opacity] duration-500", stage >= 1 ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                <div className="overflow-hidden">
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <span className="flex -space-x-2">
                      {SOLVERS.map((s, i) => (
                        <span
                          key={s.initials}
                          className={cn("grid size-7 place-items-center rounded-full text-[10px] font-semibold ring-2 ring-panel transition-all duration-500", s.tone, stage >= 1 ? "translate-x-0 opacity-100" : "translate-x-3 opacity-0")}
                          style={{ transitionDelay: `${i * 90}ms` }}
                        >
                          {s.initials}
                        </span>
                      ))}
                    </span>
                    <span className="text-xs text-muted">3 people working</span>
                    <span className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1 text-xs text-muted">
                      <MessageSquare className="size-3" /> “Which broker version are you on?”
                    </span>
                  </div>
                </div>
              </div>

              {/* Criteria */}
              <div className="flex flex-col gap-1.5">
                <p className="font-mono text-[10px] tracking-wider text-subtle uppercase">Acceptance criteria</p>
                <ul className="flex flex-col gap-1.5">
                  {CRITERIA.map((c, i) => {
                    const done = i < checked;
                    return (
                      <li key={c.text} className="flex items-start gap-2.5 text-[13px]">
                        <span
                          className={cn(
                            "mt-0.5 grid size-4 shrink-0 place-items-center rounded-[4px] border transition-all duration-300",
                            done ? "border-success bg-success text-background" : "border-border-strong bg-panel",
                          )}
                          style={{ transitionDelay: done ? `${i * 220}ms` : "0ms" }}
                        >
                          <Check className={cn("size-3 transition-transform duration-300", done ? "scale-100" : "scale-0")} strokeWidth={3} style={{ transitionDelay: done ? `${i * 220}ms` : "0ms" }} />
                        </span>
                        <span className={cn("flex-1 transition-colors duration-300", done ? "text-foreground" : "text-muted")}>{c.text}</span>
                        <span
                          className={cn("shrink-0 rounded bg-success/10 px-1.5 py-px font-mono text-[10px] text-success transition-all duration-300", done ? "opacity-100" : "opacity-0")}
                          style={{ transitionDelay: done ? `${i * 220 + 120}ms` : "0ms" }}
                        >
                          {c.evidence}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Submit: the solution package */}
              <div className={cn("grid transition-[grid-template-rows,opacity] duration-500", stage >= 2 ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                <div className="overflow-hidden">
                  <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border-strong bg-surface/60 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-medium">
                      <Sparkles className="size-3.5 text-accent" /> Solution package · v2 by RS
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {FILES.map((f, i) => (
                        <span
                          key={f.name}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md border border-border bg-panel px-2 py-1 font-mono text-[11px] transition-all duration-500",
                            stage >= 2 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
                          )}
                          style={{ transitionDelay: `${150 + i * 110}ms` }}
                        >
                          <f.icon className="size-3 text-muted" /> {f.name}
                        </span>
                      ))}
                    </div>
                    <p className="flex items-center gap-1.5 text-[11px] text-muted">
                      <ShieldCheck className="size-3" /> Files are stored for review. Uploaded code is never run.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Resolve: the stamp */}
            <div
              className={cn(
                "pointer-events-none absolute top-6 right-5 rotate-[-12deg] rounded-lg border-[3px] border-success px-3 py-1 font-mono text-lg font-bold tracking-[0.2em] text-success transition-all duration-500 ease-[var(--ease-spring)]",
                stage >= 4 ? "scale-100 opacity-90" : "scale-150 opacity-0",
              )}
            >
              ACCEPTED
            </div>
            <div
              className={cn(
                "flex items-center justify-between border-t border-border bg-success/5 px-6 py-3 text-xs transition-all duration-500",
                stage >= 4 ? "opacity-100" : "opacity-0",
              )}
            >
              <span className="font-medium text-success">Resolved · accepted solution recorded</span>
              <span className="font-mono text-success">+ reputation · portfolio entry</span>
            </div>
          </div>
          {/* Stage dots */}
          <div className="mt-4 hidden justify-center gap-1.5 lg:flex">
            {CHAPTERS.map((c, i) => (
              <span key={c.key} className={cn("h-1 rounded-full transition-all duration-500", i === stage ? "w-6 bg-foreground" : "w-1.5 bg-border-strong")} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
