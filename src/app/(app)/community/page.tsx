import type { Metadata } from "next";
import { Users } from "lucide-react";
import { ComingInPhase } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Community" };

export default function Page() {
  return (
    <ComingInPhase
      title="Community"
      icon={Users}
      phase={7}
      description="Recent discussions, resolved problems and active topics."
      detail="Built from real problem-solving activity, not a social feed."
    />
  );
}
