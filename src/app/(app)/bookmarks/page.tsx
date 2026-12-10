import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { ComingInPhase } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Bookmarks" };

export default function Page() {
  return (
    <ComingInPhase
      title="Bookmarks"
      icon={Bookmark}
      protectedPath="/bookmarks"
      phase={3}
      description="Problems you saved to come back to later."
      detail="Bookmarking saves a problem without joining it — it is separate from participation."
    />
  );
}
