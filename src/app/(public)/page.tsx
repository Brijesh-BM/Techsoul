import { ArrowRight } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";
import { TaxonomyIcon } from "@/components/ui/taxonomy-icon";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Alert, Skeleton } from "@/components/ui/states";
import { siteConfig } from "@/config/site";
import { listActiveDomains } from "@/modules/taxonomy/queries";

const steps = [
  { title: "Post", text: "Describe a real problem with its context, resources and measurable acceptance criteria." },
  { title: "Work", text: "Skilled people join, ask questions and work on it in the tools they already use." },
  { title: "Submit", text: "Solutions arrive as complete packages: explanation, code, models, designs and evidence." },
  { title: "Review", text: "Each solution is checked against your criteria. Request changes or accept the best one." },
  { title: "Resolve", text: "The accepted solution is recorded, and the solver earns reputation and a portfolio entry." },
];

export default function LandingPage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Suspense fallback={null}>
        <DeletedNotice searchParams={searchParams} />
      </Suspense>
      <section className="mx-auto flex max-w-content flex-col items-start gap-6 px-4 pt-20 pb-16 sm:px-6 sm:pt-28">
        <Badge tone="accent">Early build</Badge>
        <h1 className="max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight text-foreground sm:text-5xl">
          {siteConfig.tagline}
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted">
          Techsoul turns technical problems into workspaces. Bring the ones that need real data, real hardware
          and real judgment — and get complete, evidence-backed solutions from people who prove their skill.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/signup" size="lg">
            Get started
            <ArrowRight aria-hidden />
          </ButtonLink>
          <ButtonLink href="/explore" size="lg" variant="secondary">
            Explore problems
          </ButtonLink>
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="border-t border-border bg-surface">
        <div className="mx-auto max-w-content px-4 py-16 sm:px-6">
          <h2 id="how-it-works" className="text-xl font-semibold tracking-tight">
            How it works
          </h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map((step, index) => (
              <li key={step.title} className="flex flex-col gap-2">
                <span className="font-mono text-xs text-muted">0{index + 1}</span>
                <h3 className="text-[15px] font-semibold">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="domains" className="mx-auto max-w-content px-4 py-16 sm:px-6">
        <h2 id="domains" className="text-xl font-semibold tracking-tight">
          One workspace, every technical domain
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          The same problem-solving flow works for code, models, infrastructure, hardware and design.
        </p>
        <Suspense fallback={<DomainGridSkeleton />}>
          <DomainGrid />
        </Suspense>
      </section>
    </>
  );
}

/** Domains are database-driven (v1 §3), so this section renders at request time. */
async function DomainGrid() {
  await connection();
  const domains = await listActiveDomains();
  return (
    <ul className="mt-8 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
      {domains.map((domain) => (
        <li key={domain.id} className="flex flex-col gap-3 bg-white p-5">
          <div className="flex items-center justify-between">
            <TaxonomyIcon name={domain.icon} className="size-5 text-foreground" />
            {domain.launchStatus === "EARLY_ACCESS" && <Badge tone="outline">Early access</Badge>}
          </div>
          <h3 className="text-[15px] font-semibold">{domain.name}</h3>
          <p className="text-sm leading-relaxed text-muted">{domain.description}</p>
        </li>
      ))}
    </ul>
  );
}

function DomainGridSkeleton() {
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-40" />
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
