import type { Metadata } from "next";
import Link from "next/link";
import { BracketLink } from "@/components/night/bracket-link";
import { FaqList } from "@/components/night/faq-list";
import { PublicHero, PublicSection } from "@/components/night/public-hero";
import { FAQ } from "@/content/faq";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Straight answers about Techsoul: who owns solutions, whether solvers get paid, how quality and safety work, and how Techsoul will make money.",
};

export default function FaqPage() {
  const starts = FAQ.map((_, i) => 1 + FAQ.slice(0, i).reduce((sum, g) => sum + g.items.length, 0));
  return (
    <>
      <PublicHero
        eyebrow="FAQ"
        title="Straight answers to fair questions."
        actions={<BracketLink href="/contact">Ask us something else</BracketLink>}
      >
        Who owns the work, whether solvers get paid, what we do with your code and how this becomes a business.
      </PublicHero>

      <nav aria-label="FAQ topics" className="border-b border-border">
        <ul className="mx-auto flex max-w-content flex-wrap gap-x-8 gap-y-3 px-6 py-5 font-mono text-[12px] tracking-[0.08em] uppercase sm:px-10">
          {FAQ.map((g) => (
            <li key={g.id}>
              <Link href={`#${g.id}`} className="text-muted transition-colors hover:text-foreground">
                {g.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {FAQ.map((group, i) => (
        <PublicSection key={group.id} id={group.id} eyebrow={group.title}>
          <FaqList items={group.items} start={starts[i]} />
        </PublicSection>
      ))}
    </>
  );
}
