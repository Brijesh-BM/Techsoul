import { DotMorphBadge } from "@/components/ui/dot-morph";
import { Skeleton } from "@/components/ui/states";

/** Shown while an app page streams in. Mirrors the page header + content layout with a live dot morph. */
export default function Loading() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Loading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <DotMorphBadge cyclePreset="loading" text="Loading workspace…" accent />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
