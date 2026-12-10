import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OnboardingWizard } from "@/components/profile/onboarding-wizard";
import { Skeleton } from "@/components/ui/states";
import { requireUser } from "@/modules/auth/dal";
import { listTechnologyOptions } from "@/modules/profiles/queries";
import { listActiveDomains } from "@/modules/taxonomy/queries";

export const metadata: Metadata = { title: "Welcome" };

export default function OnboardingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] w-full max-w-2xl" />}>
      <Onboarding />
    </Suspense>
  );
}

async function Onboarding() {
  const user = await requireUser("/onboarding");
  if (user.onboardingCompleted) redirect("/home");
  const [domains, technologies] = await Promise.all([listActiveDomains(), listTechnologyOptions()]);
  return <OnboardingWizard name={user.displayName} domains={domains} technologies={technologies} />;
}
