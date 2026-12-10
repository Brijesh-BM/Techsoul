import type { Metadata } from "next";
import { FileCheck2 } from "lucide-react";
import { ComingInPhase } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "My Solutions" };

export default function Page() {
  return (
    <ComingInPhase
      title="My Solutions"
      icon={FileCheck2}
      protectedPath="/my-solutions"
      phase={7}
      description="Solutions you have submitted and where each one stands."
      detail="Drafts, submissions, review feedback, revisions and accepted work in one place."
    />
  );
}
