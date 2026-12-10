import type { Metadata } from "next";
import { House, UserRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Alert, EmptyState, Skeleton } from "@/components/ui/states";
import { requireUser } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Home" };

export default function HomePage({ searchParams }: PageProps<"/home">) {
  return (
    <div className="flex flex-col gap-8">
      <Suspense fallback={<Skeleton className="h-14 w-80" />}>
        <Greeting searchParams={searchParams} />
      </Suspense>
      <EmptyState
        icon={House}
        title="Your dashboard arrives in Phase 7"
        description="Recommended problems, recent activity and your ongoing work appear here once problems and solutions exist."
      />
    </div>
  );
}

async function Greeting({ searchParams }: Pick<PageProps<"/home">, "searchParams">) {
  const [user, params] = await Promise.all([requireUser("/home"), searchParams]);
  const firstName = user.displayName.split(" ")[0];
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={params.welcome === "1" ? `Welcome to Techsoul, ${firstName}` : `Welcome back, ${firstName}`}
        description="Post problems, solve others' problems and build a portfolio of accepted solutions."
        actions={
          <ButtonLink href={`/u/${user.username}`} variant="secondary">
            <UserRound aria-hidden /> View my profile
          </ButtonLink>
        }
      />
      {!user.onboardingCompleted && (
        <Alert title="Finish setting up your profile">
          Add your domains and technologies so people know what you work on.{" "}
          <Link href="/onboarding" className="font-medium underline underline-offset-2">Continue setup</Link>
        </Alert>
      )}
    </div>
  );
}
