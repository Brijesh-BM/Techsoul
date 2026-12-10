import type { Metadata } from "next";
import { SquarePlus } from "lucide-react";
import { ComingInPhase } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Post a Problem" };

export default function Page() {
  return (
    <ComingInPhase
      title="Post a Problem"
      icon={SquarePlus}
      protectedPath="/problems/new"
      phase={2}
      description="Describe a technical problem so the right people can solve it."
      detail="A guided five-step flow: problem type, description, domain-specific details, acceptance criteria and resources, then preview and publish."
    />
  );
}
