import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ContactForm } from "@/components/contact/contact-form";
import { PublicHero } from "@/components/night/public-hero";
import { CONTACT_TOPICS } from "@/modules/contact/schemas";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions, partnerships, press or Techsoul for your team: send the Techsoul team a message.",
};

const NOTES = [
  ["Response time", "We aim to reply within two working days"],
  ["Teams and companies", "Choose “Techsoul for my team”"],
  ["Quick answers", "Most questions are already in the FAQ"],
  ["Copyright or abuse", "Use “Report a problem with the site”"],
] as const;

export default function ContactPage({ searchParams }: PageProps<"/contact">) {
  return (
    <>
      <PublicHero eyebrow="Contact" title="Talk to the team.">
        Questions about the platform, using Techsoul for your team, partnerships or press. A person reads every message.
      </PublicHero>
      <section aria-label="Send a message" className="border-b border-border">
        <div className="mx-auto grid max-w-content gap-14 px-6 py-20 sm:px-10 md:grid-cols-[1fr_1.4fr]">
          <dl className="flex flex-col self-start">
            {NOTES.map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1 border-t border-border py-4 last:border-b">
                <dt className="font-mono text-[12px] tracking-[0.08em] text-muted uppercase">{k}</dt>
                <dd className="text-[15px]">
                  {k === "Quick answers" ? (
                    <>
                      Most questions are already in the{" "}
                      <Link href="/faq" className="underline underline-offset-4 hover:text-accent">
                        FAQ
                      </Link>
                    </>
                  ) : (
                    v
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <div className="relative border border-border bg-panel p-6 sm:p-8">
            <Suspense fallback={<ContactForm />}>
              <TopicForm searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}

/** ?topic=teams preselects the topic (used by the For teams page). */
async function TopicForm({ searchParams }: Pick<PageProps<"/contact">, "searchParams">) {
  const topic = (await searchParams).topic;
  const valid = typeof topic === "string" && topic in CONTACT_TOPICS ? topic : "general";
  return <ContactForm defaultTopic={valid} />;
}
