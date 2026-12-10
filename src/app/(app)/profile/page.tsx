import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { ComingInPhase } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Profile" };

export default function Page() {
  return (
    <ComingInPhase
      title="Profile"
      icon={UserRound}
      phase={1}
      description="Your technical profile, skills and contributions."
      detail="Profiles, skills and the Reward placeholder arrive with accounts. Reputation, tiers and the accepted-solutions portfolio follow in Phase 7."
    />
  );
}
