import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { GithubButton } from "@/components/auth/github-button";
import { GITHUB_MESSAGES } from "@/modules/auth/github-messages";
import { LoginForm } from "@/components/auth/login-form";
import { Alert, Skeleton } from "@/components/ui/states";
import { safeRedirectPath } from "@/lib/request";
import { getCurrentUser } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard
      title="Log in to Techsoul"
      footer={
        <>
          New to Techsoul?{" "}
          <Link href="/signup" className="font-medium text-foreground underline-offset-2 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<FormSkeleton />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function LoginContent({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeRedirectPath(params.next);
  if (await getCurrentUser()) redirect(next);

  return (
    <div className="flex flex-col gap-4">
      {params.reset === "1" && (
        <Alert tone="success">Your password was changed. Log in with your new password.</Alert>
      )}
      {typeof params.github === "string" && GITHUB_MESSAGES[params.github] && <Alert tone="warning">{GITHUB_MESSAGES[params.github]}</Alert>}
      <div>
        <GithubButton />
        <LoginForm next={next} />
      </div>
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-14" />
      <Skeleton className="h-14" />
      <Skeleton className="h-9" />
    </div>
  );
}
