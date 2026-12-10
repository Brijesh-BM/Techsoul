import type { Metadata } from "next";
import { FolderKanban } from "lucide-react";
import { ComingInPhase } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "My Problems" };

export default function Page() {
  return (
    <ComingInPhase
      title="My Problems"
      icon={FolderKanban}
      protectedPath="/my-problems"
      phase={7}
      description="Problems you have posted and the solutions they have received."
      detail="Track each problem's status, review queue and creator track record."
    />
  );
}
