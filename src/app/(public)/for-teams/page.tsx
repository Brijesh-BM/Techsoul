import type { Metadata } from "next";
import { BracketLink } from "@/components/night/bracket-link";
import { PublicHero, PublicSection } from "@/components/night/public-hero";
import { InView } from "@/components/motion/in-view";

export const metadata: Metadata = {
  title: "For teams",
  description: "Post your team’s hard technical problems with clear acceptance criteria, review evidence-backed solutions, and find proven people. What’s available today and what’s planned.",
};

const NOW = [
  ["Post problems with a definition of done", "Acceptance criteria, environment, what you already tried and the expected outcome. Solvers know exactly what “solved” means before they start."],
  ["Several people, one problem", "Many solvers can work independently. You compare complete solutions side by side, each scored against your criteria."],
  ["Evidence, not promises", "Technical solutions come with logs, metrics, screenshots or test output, plus run instructions and a self-check against every criterion."],
  ["Clear rights on acceptance", "You receive the license the solver chose: MIT, Apache-2.0, CC BY 4.0 or a private, creator-only license. It is recorded with the acceptance and never changes."],
  ["Sealed during review", "Only you and the solver see a solution until you accept it; accepted solutions to public problems become public. Resource files download only for verified accounts, through short-lived links. Uploaded code is never run on Techsoul."],
  ["See who is proven", "Every solver has a public portfolio of accepted work, a tier and a reliability score, so you can see who delivers in your domain."],
] as const;

const PLANNED = [
  ["Private problems", "Problems visible only to solvers you invite, for work you can’t make public."],
  ["Priority placement", "Featured visibility for problems that are time-sensitive."],
  ["Team accounts", "Several reviewers on one organization, with shared problems and history."],
  ["Talent discovery", "Search proven portfolios by domain, technology and accepted work."],
  ["Paid rewards", "Rewards paid through a regulated payment or escrow partner. Techsoul never holds the money."],
] as const;

const FIT = {
  good: [
    "A bug or bottleneck your team has been stuck on, with a reproducible setup",
    "A model, pipeline or system that must hit a measurable target",
    "A design, architecture or research question with checkable criteria",
    "Hardware, firmware or IoT problems that need hands-on experience",
  ],
  poor: [
    "Confidential code you can’t share yet (wait for private problems)",
    "Live production incidents that need an answer within hours",
    "Open-ended work with no way to say when it’s done",
  ],
};

export default function ForTeamsPage() {
  return (
    <>
      <PublicHero
        eyebrow="For teams"
        title="Bring the problems your team is stuck on."
        actions={
          <>
            <BracketLink href="/contact?topic=teams" tone="solid">
              Talk to us
            </BracketLink>
            <BracketLink href="/problems/new">Post a problem</BracketLink>
          </>
        }
      >
        Define what solved means, let proven people attempt it, and accept only what meets your criteria, with the rights
        settled up front.
      </PublicHero>

      <PublicSection eyebrow="Available today" title="Everything you need to get a hard problem solved">
        <ol className="border-b border-border">
          {NOW.map(([title, body], i) => (
            <InView as="li" key={title} className="group grid gap-3 border-t border-border py-7 md:grid-cols-[4rem_1fr_1.3fr] md:gap-8">
              <span className="font-mono text-[12px] text-subtle transition-colors group-hover:text-accent">[{String(i + 1).padStart(2, "0")}]</span>
              <h3 className="text-xl leading-snug font-medium tracking-[-0.02em]">{title}</h3>
              <p className="text-[15px] leading-relaxed text-muted">{body}</p>
            </InView>
          ))}
        </ol>
      </PublicSection>

      <PublicSection eyebrow="On the roadmap" title="Coming for teams">
        <ul className="grid border-t border-l border-border sm:grid-cols-2 lg:grid-cols-3">
          {PLANNED.map(([title, body]) => (
            <li key={title} className="flex flex-col gap-3 border-r border-b border-border p-6">
              <span className="self-start border border-border px-2 py-0.5 font-mono text-[11px] tracking-[0.08em] text-muted uppercase">Planned</span>
              <h3 className="text-lg font-medium tracking-[-0.02em]">{title}</h3>
              <p className="text-sm leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ul>
        <p className="max-w-2xl text-sm leading-relaxed text-muted">
          Interested in one of these? Tell us what you need. Early teams shape what we build first.
        </p>
      </PublicSection>

      <PublicSection eyebrow="Is it a fit?" title="What works well, and what doesn’t yet">
        <div className="grid gap-10 md:grid-cols-2">
          {(
            [
              ["Great fit", FIT.good, "bg-accent"],
              ["Not a fit yet", FIT.poor, "bg-subtle"],
            ] as const
          ).map(([label, items, dot]) => (
            <div key={label} className="flex flex-col gap-4">
              <p className="flex items-center gap-2 font-mono text-[12px] tracking-[0.08em] uppercase">
                <span aria-hidden className={`size-1.5 rounded-full ${dot}`} />
                {label}
              </p>
              <ul className="border-b border-border">
                {items.map((t) => (
                  <li key={t} className="border-t border-border py-4 text-[15px] leading-relaxed">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </PublicSection>

      <section aria-label="Get in touch" className="border-b border-border">
        <div className="mx-auto flex max-w-content flex-col items-start gap-6 px-6 py-24 sm:px-10 md:flex-row md:items-end md:justify-between">
          <h2 className="max-w-2xl text-4xl leading-none font-medium tracking-[-0.045em] sm:text-5xl">Have a problem in mind? Let’s talk it through.</h2>
          <BracketLink href="/contact?topic=teams" tone="solid">
            Contact the team
          </BracketLink>
        </div>
      </section>
    </>
  );
}
