import type { Metadata } from "next";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { QuickProblemForm } from "@/components/problems/quick-problem-form";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { requireUser } from "@/modules/auth/dal";
import { listTechnologyOptions } from "@/modules/profiles/queries";
import { listActiveCategories, listActiveDomains } from "@/modules/taxonomy/queries";

export const metadata: Metadata = { title: "Quick problem" };

export default function QuickProblemPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader
        eyebrow="New problem"
        title="Ask a quick question"
        description="For a bug or error you want explained. You can add more detail after posting."
      />
      <p className="-mt-4 text-[13px] text-muted">
        Need working code, or is it a security problem?{" "}
        <Link href="/problems/new" className="font-medium underline underline-offset-2">Use the full form</Link>.
      </p>
      <Suspense fallback={<Skeleton className="h-[36rem] w-full" />}>
        <Quick />
      </Suspense>
    </div>
  );
}

async function Quick() {
  const user = await requireUser("/problems/new/quick");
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
  const [categories, domains, technologies] = await Promise.all([listActiveCategories(), listActiveDomains(), listTechnologyOptions()]);
  return <QuickProblemForm categories={categories} domains={domains} technologies={technologies} />;
}
