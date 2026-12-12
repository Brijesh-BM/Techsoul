"use client";

import { useActionState } from "react";
import { initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { suggestTechnologyAction } from "@/modules/moderation/actions";

const KINDS = [
  ["LANGUAGE", "Language"], ["FRAMEWORK", "Framework"], ["LIBRARY", "Library"], ["DATABASE", "Database"], ["PLATFORM", "Platform"],
  ["TOOL", "Tool"], ["HARDWARE", "Hardware"], ["MODEL", "Model"], ["OTHER", "Other"],
] as const;

/** Blueprint D.2 step 1: missing technology tags can be suggested; a moderator approves them. */
export function SuggestTechnology() {
  const [state, action, pending] = useActionState(suggestTechnologyAction, initialFormState);
  return (
    <details className="rounded-md border border-border px-4 py-3 text-sm">
      <summary className="cursor-pointer text-[13px] font-medium text-muted">Can’t find a technology? Suggest it</summary>
      <form action={action} className="mt-3 flex flex-wrap items-center gap-2" key={state.ok ? state.message : "f"}>
        <Input name="name" aria-label="Technology name" placeholder="e.g. Bun" maxLength={40} className="h-8 w-48" />
        <Select name="kind" aria-label="Kind" defaultValue="TOOL" className="h-8">
          {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
        <Button type="submit" size="sm" variant="secondary" loading={pending}>Suggest</Button>
        {(state.message || state.fieldErrors) && (
          <span role="status" className={state.ok ? "w-full text-[13px] text-muted" : "w-full text-[13px] text-danger"}>
            {state.message ?? Object.values(state.fieldErrors ?? {})[0]}
          </span>
        )}
      </form>
    </details>
  );
}
