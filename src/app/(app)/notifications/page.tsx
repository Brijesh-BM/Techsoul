import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { ComingInPhase } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return (
    <ComingInPhase
      title="Notifications"
      icon={Bell}
      protectedPath="/notifications"
      phase={7}
      description="Updates on your problems, solutions and mentions."
      detail="Unread counts, mark-as-read and links straight to the related problem or solution."
    />
  );
}
