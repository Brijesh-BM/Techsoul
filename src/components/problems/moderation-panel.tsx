"use client";

import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form";
import { moderateProblemAction } from "@/modules/problems/actions";
import { MODERATION_RETURN_TEMPLATE } from "@/modules/problems/constants";

/** Moderator decision for a first problem (Blueprint C10): approve, or return with kind, specific feedback. */
export function ModerationPanel({ problemId }: { problemId: string }) {
  const [state, action, pending] = useActionState(moderateProblemAction, initialFormState);
  return (
    <section className="flex flex-col gap-4 rounded-md border border-border-strong bg-surface p-4" aria-labelledby="moderation-title">
      <div className="flex flex-col gap-1">
        <h2 id="moderation-title" className="text-sm font-semibold">Moderator review</h2>
        <p className="text-[13px] text-muted">
          This is the creator’s first problem. Approve it if it is clear, technical, legal and not a duplicate. Otherwise
          return it with specific, friendly suggestions.
        </p>
      </div>
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="problemId" value={problemId} />
        <FormMessage state={state} />
        <Field label="Feedback for the creator (when returning)" htmlFor="note" error={state.fieldErrors?.note}>
          <Textarea id="note" name="note" rows={6} defaultValue={MODERATION_RETURN_TEMPLATE} maxLength={2000} invalid={!!state.fieldErrors?.note} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" name="decision" value="approve" variant="accent" disabled={pending}>
            Approve and publish
          </Button>
          <Button type="submit" name="decision" value="return" variant="secondary" disabled={pending}>
            Return for clarification
          </Button>
        </div>
      </form>
    </section>
  );
}
