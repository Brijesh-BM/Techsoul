import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/states";

/**
 * Honest placeholder for a section whose feature is scheduled in a later phase.
 * It states which phase builds it — no fake buttons or mock data (v1 §27.1).
 */
export function ComingInPhase({
  title,
  description,
  phase,
  icon,
  detail,
}: {
  title: string;
  description: string;
  phase: number;
  icon: LucideIcon;
  detail: string;
}) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={title} description={description} />
      <EmptyState
        icon={icon}
        title={`Arrives in Phase ${phase}`}
        description={detail}
      />
    </div>
  );
}
