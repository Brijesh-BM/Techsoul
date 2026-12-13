import { cn } from "@/lib/cn";

/** Problem statuses — Blueprint E.1. */
export type ProblemStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "OPEN"
  | "IN_PROGRESS"
  | "UNDER_REVIEW"
  | "RESOLVED"
  | "CLOSED"
  | "STALE"
  | "REMOVED";

/** Solution statuses — Blueprint E.2. */
export type SolutionStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "CHANGES_REQUESTED"
  | "REVISED"
  | "ACCEPTED"
  | "REJECTED"
  | "APPEALED"
  | "NOT_SELECTED"
  | "WITHDRAWN";

type Look = { label: string; dot: string; text: string };

// Restrained by design (v1 §21.6): neutral grays, near-black for "active",
// green only for positive outcomes, muted red only where a decision went against the user.
const problemLooks: Record<ProblemStatus, Look> = {
  DRAFT: { label: "Draft", dot: "bg-subtle", text: "text-muted" },
  PENDING_REVIEW: { label: "Pending review", dot: "bg-warning", text: "text-foreground" },
  OPEN: { label: "Open", dot: "bg-accent", text: "text-foreground" },
  IN_PROGRESS: { label: "In progress", dot: "bg-foreground", text: "text-foreground" },
  UNDER_REVIEW: { label: "Under review", dot: "bg-foreground/60", text: "text-foreground" },
  RESOLVED: { label: "Resolved", dot: "bg-success", text: "text-success" },
  CLOSED: { label: "Closed", dot: "bg-subtle", text: "text-muted" },
  STALE: { label: "Stale", dot: "bg-warning", text: "text-muted" },
  REMOVED: { label: "Removed", dot: "bg-danger", text: "text-muted" },
};

const solutionLooks: Record<SolutionStatus, Look> = {
  DRAFT: { label: "Draft", dot: "bg-subtle", text: "text-muted" },
  SUBMITTED: { label: "Submitted", dot: "bg-foreground", text: "text-foreground" },
  UNDER_REVIEW: { label: "Under review", dot: "bg-foreground/60", text: "text-foreground" },
  CHANGES_REQUESTED: { label: "Changes requested", dot: "bg-warning", text: "text-foreground" },
  REVISED: { label: "Revised", dot: "bg-foreground", text: "text-foreground" },
  ACCEPTED: { label: "Accepted", dot: "bg-success", text: "text-success" },
  REJECTED: { label: "Rejected", dot: "bg-danger", text: "text-danger" },
  APPEALED: { label: "Appealed", dot: "bg-warning", text: "text-foreground" },
  NOT_SELECTED: { label: "Not selected", dot: "bg-subtle", text: "text-muted" },
  WITHDRAWN: { label: "Withdrawn", dot: "bg-subtle", text: "text-muted" },
};

function StatusPill({ look, className }: { look: Look; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-panel py-0.5 pr-2.5 pl-2 text-xs font-medium whitespace-nowrap",
        look.text,
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", look.dot)} />
      {look.label}
    </span>
  );
}

export function ProblemStatusBadge({ status, className }: { status: ProblemStatus; className?: string }) {
  return <StatusPill look={problemLooks[status]} className={className} />;
}

export function SolutionStatusBadge({ status, className }: { status: SolutionStatus; className?: string }) {
  return <StatusPill look={solutionLooks[status]} className={className} />;
}

export const problemStatuses = Object.keys(problemLooks) as ProblemStatus[];
export const solutionStatuses = Object.keys(solutionLooks) as SolutionStatus[];
