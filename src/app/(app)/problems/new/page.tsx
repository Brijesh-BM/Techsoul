import type { Metadata } from "next";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { NewProblemForm } from "@/components/problems/new-problem-form";
import { WizardProgress } from "@/components/problems/wizard-progress";
import { SuggestTechnology } from "@/components/problems/suggest-technology";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { requireUser } from "@/modules/auth/dal";
import { listTechnologyOptions } from "@/modules/profiles/queries";
import { listActiveCategories, listActiveDomains } from "@/modules/taxonomy/queries";

export const metadata: Metadata = { title: "Post a Problem" };

export default function NewProblemPage() {
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <PageHeader eyebrow="New problem"
        title="Post a Problem"
        description="Describe a hard technical problem so the right people can solve it. Your draft is saved as you go."
      />
      <p className="-mt-4 text-[13px] text-muted">
        Just want a bug or error explained?{" "}
        <Link href="/problems/new/quick" className="font-medium underline underline-offset-2">Ask a quick question</Link> instead.
      </p>
      <Suspense fallback={<Skeleton className="h-[36rem] w-full" />}>
        <NewProblem />
      </Suspense>
    </div>
  );
}

async function NewProblem() {
  const user = await requireUser("/problems/new");
  if (!user.emailVerified) {
    return (
      <EmptyState
        icon={MailCheck}
        title="Verify your email to post problems"
        description="Verified accounts keep Techsoul free of spam. Check your inbox for the link, or send a new one from Settings."
        action={<ButtonLink href="/settings">Go to Settings</ButtonLink>}
      />
    );
  }
  const [categories, domains, technologies] = await Promise.all([
    listActiveCategories(),
    listActiveDomains(),
    listTechnologyOptions(),
  ]);
  return (
    <>
      <WizardProgress current={1} />
      <NewProblemForm categories={categories} domains={domains} technologies={technologies} />
      <SuggestTechnology />
    </>
  );
}
