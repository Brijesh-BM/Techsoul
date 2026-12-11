import type { Metadata } from "next";
import { Award, BadgeCheck, Eye, FileCheck2, Lock, MessagesSquare, Scale, ShieldCheck, Sparkles, SquarePlus } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "How it works",
  description: "How Techsoul works: post a hard technical problem with acceptance criteria, solvers submit sealed, structured solutions, and the creator reviews against the criteria.",
};

const STEPS = [
  { icon: SquarePlus, title: "Post a problem", text: "Choose the type and domain, describe what happens and what should happen, say what you already tried (including AI), and write acceptance criteria. Your first problem is checked by a moderator." },
  { icon: Eye, title: "Solvers find it", text: "Problems are searchable by domain, technology, difficulty and effort. Unsolved problems get a visibility boost, and every card shows the creator’s track record." },
  { icon: MessagesSquare, title: "Clarify together", text: "Solvers follow or start working and ask questions. Answers the creator pins become part of the requirements, and everyone following is told." },
  { icon: FileCheck2, title: "Submit a solution", text: "A solution is a package: explanation, files, links, code, evidence, run instructions, a self-check against each criterion, an AI-use disclosure and the license offered on acceptance." },
  { icon: Scale, title: "Review against the criteria", text: "The creator scores each criterion, then accepts, requests changes or rejects with written feedback. Rejections can be appealed once. Good work that isn’t chosen can get an honorable mention." },
  { icon: Award, title: "Resolve and build your portfolio", text: "Acceptance resolves the problem, grants the license and adds the solution to the solver’s portfolio and reputation. Solvers can publish their solution for everyone to learn from." },
];

const PRINCIPLES = [
  { icon: Lock, title: "Sealed solutions", text: "Only the solver and the problem creator can see a solution’s contents. Solvers keep all rights unless their solution is accepted." },
  { icon: BadgeCheck, title: "Honest track records", text: "Acceptance rates, review speed and problems left waiting are public, so solvers can decide where to spend their time." },
  { icon: Sparkles, title: "AI disclosed, not hidden", text: "Every solution states whether AI was used. Evidence is required for technical solutions." },
  { icon: ShieldCheck, title: "Safe by default", text: "Uploads are checked by type and content, downloads are short-lived and authorized, and uploaded code is never executed on the platform." },
];

/** About / How it works (v1 §22 public pages). */
export default function AboutPage() {
  return (
    <div className="mx-auto flex max-w-content flex-col gap-16 px-4 py-16 sm:px-6">
      <section className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Hard technical problems, solved with structure</h1>
        <p className="text-[15px] leading-relaxed text-muted">
          Techsoul is a place for problems that a quick answer can’t fix — across software, AI/ML, data, DevOps, security,
          IoT and UI/UX. Each problem gets a workspace, clear acceptance criteria and solutions you can actually verify.
        </p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/explore">Explore problems</ButtonLink>
          <ButtonLink href="/signup" variant="secondary">Create an account</ButtonLink>
        </div>
      </section>

      <section className="flex flex-col gap-6" aria-labelledby="steps">
        <h2 id="steps" className="text-xl font-semibold">How it works</h2>
        <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-2 rounded-lg border border-border p-5">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span className="font-mono text-xs text-muted">0{i + 1}</span>
                <s.icon className="size-4 text-muted" aria-hidden /> {s.title}
              </span>
              <p className="text-sm leading-relaxed text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-6" aria-labelledby="principles">
        <h2 id="principles" className="text-xl font-semibold">What we promise</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <li key={p.title} className="flex gap-3 rounded-lg bg-surface p-5">
              <p.icon className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span className="flex flex-col gap-1">
                <span className="text-sm font-semibold">{p.title}</span>
                <span className="text-sm leading-relaxed text-muted">{p.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-lg border border-border p-6 text-sm text-muted">
        <p>
          <strong className="font-medium text-foreground">Rewards:</strong> Techsoul is free. Reputation, badges and a
          verifiable portfolio recognise accepted work today; paid rewards may come later through a regulated payment partner.
        </p>
      </section>
    </div>
  );
}
