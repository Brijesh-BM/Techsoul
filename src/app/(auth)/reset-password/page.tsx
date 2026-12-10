import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/password-reset-forms";
import { ButtonLink } from "@/components/ui/button";
import { Alert, Skeleton } from "@/components/ui/states";
import { findValidResetToken } from "@/modules/auth/tokens";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthCard
      title="Choose a new password"
      description="After the change, you'll be signed out everywhere and can log in with the new password."
      footer={
        <Link href="/login" className="font-medium text-foreground underline-offset-2 hover:underline">
          Back to log in
        </Link>
      }
    >
      <Suspense fallback={<Skeleton className="h-40" />}>
        <ResetContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function ResetContent({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  const valid = typeof token === "string" && token.length <= 200 && (await findValidResetToken(token)) !== null;
  if (!valid) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="error" title="This link can't be used">
          Reset links expire after 1 hour and work only once.
        </Alert>
        <ButtonLink href="/forgot-password" variant="secondary" className="w-full">
          Request a new link
        </ButtonLink>
      </div>
    );
  }
  return <ResetPasswordForm token={token} />;
}
