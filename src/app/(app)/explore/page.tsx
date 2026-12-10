import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { ComingInPhase } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Explore Problems" };

export default function Page() {
  return (
    <ComingInPhase
      title="Explore Problems"
      icon={Compass}
      phase={3}
      description="Find problems that match your skills across every technical domain."
      detail="Search, filters (domain, type, technology, difficulty, effort, status) and sorting, including a 'needs solutions' view."
    />
  );
}
