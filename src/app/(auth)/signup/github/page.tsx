import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { GithubSignupForm } from "@/components/auth/github";
import { Alert, Skeleton } from "@/components/ui/states";
import { findPendingSignup } from "@/modules/auth/github";
import { GITHUB_SIGNUP_COOKIE } from "@/modules/auth/github-messages";

export const metadata: Metadata = { title: "Finish signing up" };

export default function GithubSignupPage() {
  return (
    <AuthCard
      title="Finish creating your account"
      footer={
        <Link href="/login" className="font-medium text-foreground underline-offset-2 hover:underline">
          Back to log in
        </Link>
      }
    >
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Complete />
      </Suspense>
    </AuthCard>
  );
}

async function Complete() {
  const pending = await findPendingSignup((await cookies()).get(GITHUB_SIGNUP_COOKIE)?.value);
  if (!pending) return <Alert tone="warning">This sign-up has expired. Start again with “Continue with GitHub” on the log in page.</Alert>;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Signed in with GitHub as <strong className="text-foreground">{pending.githubLogin}</strong> ({pending.email}).
      </p>
      <GithubSignupForm name={pending.name} login={pending.githubLogin} />
    </div>
  );
}
