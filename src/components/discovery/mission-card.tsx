import { ArrowRight, Orbit } from "lucide-react";
import Link from "next/link";
import { TaxonomyIcon } from "@/components/ui/taxonomy-icon";
import { codename } from "@/lib/codename";
import type { ProblemCardData } from "@/modules/discovery/search";
import { DIFFICULTY_LABELS, EFFORT_LABELS } from "@/modules/problems/constants";

const days = (date: Date | null, now: Date) => (date ? Math.max(0, Math.floor((now.getTime() - date.getTime()) / 86_400_000)) : 0);

/** A static night sky (CSS only): no animation, so it costs nothing while the page sits idle. */
const SKY =
  "radial-gradient(1px 1px at 12% 22%,rgba(255,255,255,.8),transparent 60%),radial-gradient(1px 1px at 28% 68%,rgba(255,255,255,.5),transparent 60%),radial-gradient(1.5px 1.5px at 46% 14%,rgba(255,255,255,.7),transparent 60%),radial-gradient(1px 1px at 63% 82%,rgba(255,255,255,.45),transparent 60%),radial-gradient(1px 1px at 78% 34%,rgba(255,255,255,.6),transparent 60%),radial-gradient(1.5px 1.5px at 91% 72%,rgba(255,255,255,.5),transparent 60%),radial-gradient(1px 1px at 37% 42%,rgba(255,255,255,.35),transparent 60%),radial-gradient(1px 1px at 8% 88%,rgba(255,255,255,.5),transparent 60%),radial-gradient(60% 90% at 85% 10%,rgba(127,191,140,.22),transparent 60%),radial-gradient(50% 70% at 10% 100%,rgba(127,214,255,.10),transparent 60%)";

/**
 * "Mission of the day": the open problem that has waited longest for a first solution, presented
 * as a briefing — codename, what solved means, how hard, how long it has waited.
 */
export function MissionCard({ problem, now }: { problem: ProblemCardData; now: Date }) {
  const waited = days(problem.publishedAt, now);
  const facts = [
    { k: "Solved when", v: problem._count.criteria ? `${problem._count.criteria} criteria met` : "See the brief" },
    { k: "Difficulty", v: problem.difficulty ? DIFFICULTY_LABELS[problem.difficulty] : "—" },
    { k: "Effort", v: problem.estimatedEffort ? EFFORT_LABELS[problem.estimatedEffort] : "—" },
    { k: "Waiting", v: `${waited} ${waited === 1 ? "day" : "days"}` },
  ];
  return (
    <section
      aria-label="Mission of the day"
      className="group relative isolate flex h-full flex-col justify-between gap-8 overflow-hidden rounded-2xl bg-space p-6 text-white shadow-lift sm:p-8"
      style={{ backgroundImage: SKY }}
    >
      <div
        aria-hidden
        className="absolute -right-24 -bottom-36 -z-10 size-72 rounded-full bg-[radial-gradient(circle_at_30%_30%,#b9e3c1,#527d5b_45%,#0b0d10_78%)] opacity-80 shadow-[0_0_90px_rgba(127,191,140,0.3)] transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-105 group-hover:-rotate-6"
      >
        <span className="absolute inset-[-34px] rounded-full border border-white/10 [transform:rotateX(72deg)]" />
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tracking-[0.22em] text-accent-glow uppercase">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="size-1.5 rounded-full bg-accent-glow shadow-[0_0_8px_#7fbf8c]" />
            Mission of the day
          </span>
          <span className="text-white/40">·</span>
          <span className="inline-flex items-center gap-1.5 text-white/60 normal-case tracking-normal">
            <TaxonomyIcon name={problem.domain.icon} className="size-3.5" /> {problem.domain.name}
          </span>
        </div>
        <p className="font-mono text-4xl font-semibold tracking-[0.06em] text-white/95 sm:text-5xl" aria-label={`Codename ${codename(problem.id)}`}>
          {codename(problem.id)}
        </p>
        <h3 className="max-w-xl text-xl leading-snug font-semibold tracking-[-0.01em] text-balance sm:text-2xl">
          <Link href={`/problems/${problem.id}`} className="after:absolute after:inset-0 after:content-['']">
            {problem.title}
          </Link>
        </h3>
        <p className="line-clamp-2 max-w-xl text-sm leading-relaxed text-white/60">{problem.summary}</p>
      </div>

      <div className="flex flex-col gap-5">
        <dl className="grid max-w-xl grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          {facts.map((f) => (
            <div key={f.k} className="flex flex-col gap-0.5 border-l border-white/15 pl-3">
              <dt className="font-mono text-[10px] tracking-wider text-white/45 uppercase">{f.k}</dt>
              <dd className="text-[13px] font-medium">{f.v}</dd>
            </div>
          ))}
        </dl>
        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <Link
            href={`/problems/${problem.id}`}
            className="btn-sheen inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-ink transition-transform duration-300 hover:translate-x-0.5"
          >
            Take the mission <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link href="/space" className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-white/70 transition-colors hover:text-white">
            <Orbit className="size-4" aria-hidden /> See it in Space
          </Link>
        </div>
      </div>
    </section>
  );
}

/** A compact "also waiting" row for the runners-up next to the mission. */
export function WaitingRow({ problem, now }: { problem: ProblemCardData; now: Date }) {
  const waited = days(problem.publishedAt, now);
  return (
    <Link
      href={`/problems/${problem.id}`}
      className="group flex h-full flex-col justify-between gap-3 rounded-xl border border-border bg-white/80 p-4 backdrop-blur-sm transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lift"
    >
      <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] tracking-wider text-muted">
        <span className="transition-colors group-hover:text-accent">{codename(problem.id)}</span>
        <span>waiting {waited}d</span>
      </div>
      <p className="line-clamp-2 text-[15px] leading-snug font-medium">{problem.title}</p>
      <div className="flex items-center gap-2 text-xs text-muted">
        <TaxonomyIcon name={problem.domain.icon} className="size-3.5" /> {problem.domain.name}
        {problem._count.criteria > 0 && <><span aria-hidden>·</span> {problem._count.criteria} criteria</>}
        <ArrowRight className="ml-auto size-4 text-subtle transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden />
      </div>
    </Link>
  );
}
