"use client";

import { useState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { useManualSubmit } from "@/components/problems/step-form";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type { VerificationKind } from "@/generated/prisma/enums";
import { recordVerificationAction } from "@/modules/verification/actions";
import { METHOD_LIMITS, VERIFICATION_KINDS } from "@/modules/verification/rules";

export function VerificationForm({ solutionId, versionId, kinds, commitSha }: { solutionId: string; versionId: string; kinds: VerificationKind[]; commitSha?: string }) {
  // Submitted by hand: React resets a form action's dropdowns, losing the choices after an error.
  const { state, pending, onSubmit } = useManualSubmit(recordVerificationAction);
  const [open, setOpen] = useState(false);
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};

  if (!open) {
    return (
      <div>
        <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>Record a check</Button>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} className="flex max-w-xl flex-col gap-3 rounded-md border border-border p-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="solutionId" value={solutionId} />
      <input type="hidden" name="versionId" value={versionId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="What did you do?" htmlFor="v-kind">
          <Select id="v-kind" name="kind" defaultValue={v.kind ?? kinds[0]}>
            {kinds.map((k) => <option key={k} value={k}>{VERIFICATION_KINDS[k]}</option>)}
          </Select>
        </Field>
        <Field label="Result" htmlFor="v-outcome" error={e.outcome}>
          <Select id="v-outcome" name="outcome" defaultValue={v.outcome ?? ""}>
            <option value="" disabled>Choose…</option>
            <option value="passed">It worked</option>
            <option value="failed">It did not work</option>
          </Select>
        </Field>
      </div>
      <Field label="What you ran and what you saw" htmlFor="v-method" error={e.method} hint={`At least ${METHOD_LIMITS.min} characters. No passwords or keys.`}>
        <Textarea id="v-method" name="method" rows={4} maxLength={METHOD_LIMITS.max} defaultValue={v.method} invalid={!!e.method} />
      </Field>
      <Field label="Environment" htmlFor="v-env" error={e.environment} hint="Optional, e.g. Node 24, PostgreSQL 17, Ubuntu.">
        <Input id="v-env" name="environment" maxLength={METHOD_LIMITS.environment} defaultValue={v.environment} />
      </Field>
      <Field label="Commit SHA" htmlFor="v-sha" error={e.commitSha} hint="Needed for a commit test; optional otherwise.">
        <Input id="v-sha" name="commitSha" maxLength={40} className="font-mono" defaultValue={v.commitSha ?? commitSha} invalid={!!e.commitSha} />
      </Field>
      <div><Button type="submit" size="sm" loading={pending}>Save check</Button></div>
    </form>
  );
}
