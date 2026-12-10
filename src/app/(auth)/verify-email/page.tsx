import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";
import { ButtonLink } from "@/components/ui/button";
import { Alert, Skeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Verify your email", referrer: "no-referrer" };

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <AuthCard
      title="Verify your email"
      description="Verified accounts can post problems, comment and submit solutions."
    >
      <Suspense fallback={<Skeleton className="h-9" />}>
        <VerifyContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function VerifyContent({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length < 20 || token.length > 200) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="error">This verification link is incomplete. Open the link from your email again.</Alert>
        <ButtonLink href="/settings" variant="secondary" className="w-full">
          Send a new link
        </ButtonLink>
      </div>
    );
  }
  return <VerifyEmailForm token={token} />;
}
