import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { GithubButton } from "@/components/auth/github-button";
import { SignupForm } from "@/components/auth/signup-form";
import { getCurrentUser } from "@/modules/auth/dal";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <AuthCard
      title="Create your Techsoul account"
      description="One account to post problems and to solve them."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-foreground underline-offset-2 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <GithubButton />
      <SignupForm />
    </AuthCard>
  );
}

async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/home");
  return null;
}
