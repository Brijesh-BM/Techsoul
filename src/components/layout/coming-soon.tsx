import type { LucideIcon } from "lucide-react";
import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/require-auth";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/states";

/**
 * Honest placeholder for a section whose feature is scheduled in a later phase.
 * It states which phase builds it — no fake buttons or mock data (v1 §27.1).
 * Pass `protectedPath` for sections that require sign-in.
 */
export function ComingInPhase({
  title,
  description,
  phase,
  icon,
  detail,
  protectedPath,
}: {
  title: string;
  description: string;
  phase: number;
  icon: LucideIcon;
  detail: string;
  protectedPath?: string;
}) {
  return (
    <div className="flex flex-col gap-8">
      {protectedPath && (
        <Suspense fallback={null}>
          <RequireAuth returnTo={protectedPath} />
        </Suspense>
      )}
      <PageHeader title={title} description={description} />
      <EmptyState icon={icon} title={`Arrives in Phase ${phase}`} description={detail} />
    </div>
  );
}
