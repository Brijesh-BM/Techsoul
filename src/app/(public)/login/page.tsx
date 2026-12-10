import type { Metadata } from "next";
import { KeyRound } from "lucide-react";
import { EmptyState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-prose px-4 py-20 sm:px-6">
      <EmptyState
        icon={KeyRound}
        title="Accounts arrive in Phase 1"
        description="Registration, email verification, login and password recovery are the next phase of the build."
      />
    </div>
  );
}
