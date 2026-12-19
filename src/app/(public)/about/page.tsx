import type { Metadata } from "next";
import { Award, BadgeCheck, Eye, FileCheck2, Lock, MessagesSquare, Scale, ShieldCheck, Sparkles, SquarePlus } from "lucide-react";
import { InView } from "@/components/motion/in-view";
import { BracketLink } from "@/components/night/bracket-link";
import { PublicHero, PublicSection } from "@/components/night/public-hero";

export const metadata: Metadata = {
  title: "How it works",
  description: "How Techsoul works: post a hard technical problem with acceptance criteria, solvers submit sealed, structured solutions, and the creator reviews against the criteria.",
};

const STEPS = [
  { icon: SquarePlus, title: "Post a problem", text: "Choose the type and domain, describe what happens and what should happen, say what you already tried (including AI), and write acceptance criteria." },
  { icon: Eye, title: "Solvers find it", text: "Problems are searchable by domain, technology, difficulty and effort. Unsolved problems get a visibility boost, and every card shows the creator’s track record." },
  { icon: MessagesSquare, title: "Clarify together", text: "Solvers follow or start working and ask questions. Answers the creator pins become part of the requirements, and everyone following is told." },
  { icon: FileCheck2, title: "Submit a solution", text: "A solution is a package: explanation, files, links, code, evidence, run instructions, a self-check against each criterion, an AI-use disclosure and the license offered on acceptance." },
  { icon: Scale, title: "Review against the criteria", text: "The creator scores each criterion, then accepts, requests changes or rejects with written feedback. Rejections can be appealed once. Good work that isn’t chosen can get an honorable mention." },
  { icon: Award, title: "Resolve and build your portfolio", text: "Acceptance resolves the problem, grants the license and adds the solution to the solver’s portfolio and reputation. Accepted solutions to public problems become public for everyone to learn from, and the solver can unpublish them." },
];

const PRINCIPLES = [
  { icon: Lock, title: "Sealed solutions", text: "Until a solution is accepted or published, only the solver and the problem creator can see its contents. Solvers keep all rights unless their solution is accepted." },
  { icon: BadgeCheck, title: "Honest track records", text: "Acceptance rates, review speed and problems left waiting are public, so solvers can decide where to spend their time." },
  { icon: Sparkles, title: "AI disclosed, not hidden", text: "Every solution states whether AI was used. Evidence is required for technical solutions." },
  { icon: ShieldCheck, title: "Safe by default", text: "Uploads are checked by type and content, downloads are short-lived and authorized, and uploaded code is never executed on the platform." },
];

/** About / How it works (v1 §22 public pages). */
export default function AboutPage() {
  return (
    <>
      <PublicHero
        eyebrow="About Techsoul"
        title="How it works."
        actions={
          <>
            <BracketLink href="/explore" tone="solid">
              Explore problems
            </BracketLink>
            <BracketLink href="/signup">Create an account</BracketLink>
          </>
        }
      >
        Techsoul is for problems a quick answer can’t fix, across software, AI/ML, data, DevOps, security, IoT and UI/UX.
        Each problem gets a workspace, clear acceptance criteria and solutions you can actually verify.
      </PublicHero>

      <PublicSection eyebrow="The lifecycle" title="Six steps from problem to proof">
        <ol className="border-b border-border">
          {STEPS.map((s, i) => (
            <InView as="li" key={s.title} className="group grid gap-3 border-t border-border py-7 md:grid-cols-[4rem_1fr_1.4fr] md:gap-8">
              <span className="font-mono text-[12px] text-subtle transition-colors group-hover:text-accent">[{String(i + 1).padStart(2, "0")}]</span>
              <h3 className="flex items-center gap-3 text-xl leading-snug font-medium tracking-[-0.02em]">
                <s.icon className="size-5 shrink-0 text-muted transition-colors group-hover:text-accent" aria-hidden />
                {s.title}
              </h3>
              <p className="text-[15px] leading-relaxed text-muted">{s.text}</p>
            </InView>
          ))}
        </ol>
      </PublicSection>

      <PublicSection eyebrow="Our promises" title="What we promise">
        <ul className="grid border-t border-l border-border sm:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <li key={p.title} className="flex flex-col gap-3 border-r border-b border-border p-6">
              <p.icon className="size-5 text-accent" aria-hidden />
              <h3 className="text-lg font-medium tracking-[-0.02em]">{p.title}</h3>
              <p className="text-sm leading-relaxed text-muted">{p.text}</p>
            </li>
          ))}
        </ul>
      </PublicSection>

      <PublicSection eyebrow="Rewards">
        <div className="flex flex-col items-start gap-6">
          <p className="max-w-3xl text-2xl leading-snug font-medium tracking-[-0.02em]">
            Techsoul is free. Reputation, badges and a verifiable portfolio recognise accepted work today. Paid rewards come
            later, and only through a regulated payment partner.
          </p>
          <BracketLink href="/faq">Read the FAQ</BracketLink>
        </div>
      </PublicSection>
    </>
  );
}
