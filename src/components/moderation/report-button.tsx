"use client";

import { Flag } from "lucide-react";
import { useActionState, useState } from "react";
import { initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/form";
import type { ReportTargetType } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { fileReportAction } from "@/modules/moderation/actions";
import { REASONS_FOR, REPORT_REASONS } from "@/modules/moderation/rules";

/** "Report" (Blueprint D.12): a small inline form with the reasons that fit this kind of content. */
export function ReportButton({ targetType, targetId, label = "Report", className }: { targetType: ReportTargetType; targetId: string; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(fileReportAction, initialFormState);
  if (state.ok) return <p role="status" className="text-[13px] text-muted">{state.message}</p>;
  return (
    <div className={cn("flex flex-col items-start gap-2", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-sm text-[13px] text-muted hover:text-foreground"
      >
        <Flag className="size-3.5" aria-hidden /> {label}
      </button>
      {open && (
        <form action={action} className="flex w-full max-w-md flex-col gap-2 rounded-md border border-border p-3">
          <input type="hidden" name="targetType" value={targetType} />
          <input type="hidden" name="targetId" value={targetId} />
          <Select name="reason" aria-label="Reason" defaultValue={REASONS_FOR[targetType][0]}>
            {REASONS_FOR[targetType].map((r) => <option key={r} value={r}>{REPORT_REASONS[r]}</option>)}
          </Select>
          <Textarea name="details" rows={2} maxLength={1000} aria-label="Details" placeholder="Optional details for the moderators" />
          {state.message && <p className="text-[13px] text-danger" role="alert">{state.message}</p>}
          <div className="flex gap-2">
            <Button type="submit" size="sm" variant="secondary" loading={pending}>Send report</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          </div>
        </form>
      )}
    </div>
  );
}
