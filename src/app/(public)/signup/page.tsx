import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import { EmptyState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <div className="mx-auto max-w-prose px-4 py-20 sm:px-6">
      <EmptyState
        icon={UserPlus}
        title="Accounts arrive in Phase 1"
        description="Registration (18+, verified email), onboarding and profiles are the next phase of the build."
      />
    </div>
  );
}
