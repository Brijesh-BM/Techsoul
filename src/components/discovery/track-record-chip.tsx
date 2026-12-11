import { cn } from "@/lib/cn";
import type { TrackRecord } from "@/modules/discovery/track-record";

/** Creator track record (Blueprint C2): a small, honest chip with the detail on hover and for screen readers. */
export function TrackRecordChip({ record, className }: { record: TrackRecord; className?: string }) {
  return (
    <span
      title={record.detail}
      className={cn(
        "inline-flex items-center rounded-sm border px-1.5 py-0.5 text-xs",
        record.tone === "good" && "border-accent-border bg-accent-surface text-success",
        record.tone === "warn" && "border-warning-border bg-warning-surface text-warning",
        record.tone === "neutral" && "border-border text-muted",
        className,
      )}
    >
      {record.label}
      <span className="sr-only"> — {record.detail}</span>
    </span>
  );
}
