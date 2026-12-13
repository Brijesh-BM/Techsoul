import { Check, RotateCcw, X } from "lucide-react";
import type { SolutionStatus } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";

/**
 * Where a piece of work stands in the solution lifecycle (Blueprint E.2), drawn as a track:
 * Joined → Drafting → Submitted → In review → Decision. One glance says what happens next.
 * `status` null means the user has joined the problem but has not started a solution.
 */
const STAGES = ["Joined", "Drafting", "Submitted", "In review", "Decision"] as const;

type Outcome = "progress" | "loop" | "won" | "lost" | "stopped";

function position(status: SolutionStatus | null): { at: number; outcome: Outcome; note?: string } {
  switch (status) {
    case null:
      return { at: 0, outcome: "progress" };
    case "DRAFT":
      return { at: 1, outcome: "progress" };
    case "SUBMITTED":
      return { at: 2, outcome: "progress" };
    case "UNDER_REVIEW":
      return { at: 3, outcome: "progress" };
    case "REVISED":
      return { at: 3, outcome: "progress", note: "Revised" };
    case "CHANGES_REQUESTED":
      return { at: 3, outcome: "loop", note: "Changes requested" };
    case "APPEALED":
      return { at: 3, outcome: "loop", note: "Appealed" };
    case "ACCEPTED":
      return { at: 4, outcome: "won", note: "Accepted" };
    case "REJECTED":
      return { at: 4, outcome: "lost", note: "Rejected" };
    case "NOT_SELECTED":
      return { at: 4, outcome: "stopped", note: "Not selected" };
    case "WITHDRAWN":
      return { at: 4, outcome: "stopped", note: "Withdrawn" };
  }
}

export function LifecycleTrack({ status, className }: { status: SolutionStatus | null; className?: string }) {
  const { at, outcome, note } = position(status);
  const pct = (at / (STAGES.length - 1)) * 100;
  const fill =
    outcome === "won" ? "bg-success" : outcome === "lost" ? "bg-danger/70" : outcome === "stopped" ? "bg-subtle" : "bg-gradient-to-r from-foreground/70 to-accent";
  const label = note ?? STAGES[at];

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)} role="img" aria-label={`Stage ${at + 1} of ${STAGES.length}: ${label}`}>
      <div className="relative mx-1.5 h-4">
        <div className="absolute top-1/2 right-0 left-0 h-[3px] -translate-y-1/2 rounded-full bg-border" />
        <div
          className={cn("absolute top-1/2 left-0 h-[3px] origin-left -translate-y-1/2 animate-track-fill rounded-full", fill)}
          style={{ width: `${pct}%` }}
        />
        {STAGES.map((stage, i) => {
          const done = i < at;
          const current = i === at;
          return (
            <span
              key={stage}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${(i / (STAGES.length - 1)) * 100}%` }}
            >
              {current ? (
                <span
                  className={cn(
                    "grid size-4 place-items-center rounded-full text-background ring-4",
                    outcome === "won" && "bg-success ring-success/15",
                    outcome === "lost" && "bg-danger ring-danger/15",
                    outcome === "stopped" && "bg-subtle ring-border",
                    outcome === "loop" && "bg-warning ring-warning/20",
                    outcome === "progress" && "bg-foreground ring-accent/20",
                  )}
                >
                  {outcome === "won" && <Check className="size-2.5" strokeWidth={3} aria-hidden />}
                  {outcome === "lost" && <X className="size-2.5" strokeWidth={3} aria-hidden />}
                  {outcome === "loop" && <RotateCcw className="size-2.5" strokeWidth={3} aria-hidden />}
                  {outcome === "progress" && <span className="size-1.5 rounded-full bg-accent-glow" />}
                </span>
              ) : (
                <span className={cn("block size-2 rounded-full", done ? "bg-foreground/70" : "border border-border-strong bg-panel")} />
              )}
            </span>
          );
        })}
      </div>
      <div className="flex justify-between font-mono text-[10px] tracking-wide text-subtle uppercase">
        {STAGES.map((stage, i) => (
          <span key={stage} className={cn("hidden sm:inline", i === at && "text-foreground")}>
            {i === at ? label : stage}
          </span>
        ))}
        <span className="text-foreground sm:hidden">{label}</span>
      </div>
    </div>
  );
}
