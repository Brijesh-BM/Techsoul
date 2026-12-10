import type { Metadata } from "next";
import { House } from "lucide-react";
import { ComingInPhase } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Home" };

export default function Page() {
  return (
    <ComingInPhase
      title="Home"
      icon={House}
      phase={7}
      description="Your overview: recommended problems, recent activity and your ongoing work."
      detail="The dashboard is assembled once problems, solutions and notifications exist, so it can show real activity instead of placeholders."
    />
  );
}
