import type { Metadata } from "next";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { QuickProblemForm } from "@/components/problems/quick-problem-form";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { requireUser } from "@/modules/auth/dal";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/states";
import { importIssue } from "@/modules/github/import";
import { listTechnologyOptions } from "@/modules/profiles/queries";
import { listActiveCategories, listActiveDomains } from "@/modules/taxonomy/queries";

export const metadata: Metadata = { title: "Quick problem" };

export default function QuickProblemPage({ searchParams }: PageProps<"/problems/new/quick">) {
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
        <Quick searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Quick({ searchParams }: Pick<PageProps<"/problems/new/quick">, "searchParams">) {
  const [user, params] = await Promise.all([requireUser("/problems/new/quick"), searchParams]);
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
  const issueUrl = typeof params.issue === "string" ? params.issue : "";
  const imported = issueUrl ? await importIssue(user.id, issueUrl) : null;
  const draft = imported && !("error" in imported) ? imported : null;

  return (
    <>
      <form method="get" className="flex flex-col gap-2 rounded-md border border-border p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Field label="Start from a public GitHub issue" htmlFor="issue" hint="Only post issues you maintain or are allowed to share.">
            <Input id="issue" name="issue" type="url" maxLength={300} defaultValue={issueUrl} placeholder="https://github.com/owner/repo/issues/123" />
          </Field>
        </div>
        <Button type="submit" variant="secondary">Import</Button>
      </form>
      {imported && "error" in imported && <Alert tone="warning">{imported.error}</Alert>}
      {draft && <Alert tone="success">Issue imported. Check the text, fill in the rest, then post.</Alert>}
      {/* The key remounts the form so a newly imported issue replaces the field values. */}
      <QuickProblemForm key={issueUrl} initial={draft ?? undefined} categories={categories} domains={domains} technologies={technologies} />
    </>
  );
}
