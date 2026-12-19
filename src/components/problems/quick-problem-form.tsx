"use client";

import { FormMessage } from "@/components/forms/form-message";
import { TechnologyPicker, type TechnologyOption } from "@/components/profile/technology-picker";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { createQuickProblemAction } from "@/modules/problems/actions";
import { EFFORT_LABELS, LIMITS } from "@/modules/problems/constants";
import { useManualSubmit } from "./step-form";

type Option = { id: string; name: string };

/** One page: enough to reproduce and explain a problem. Everything else can be added later. */
export function QuickProblemForm({
  categories,
  domains,
  technologies,
  initial,
}: {
  categories: Option[];
  domains: Option[];
  technologies: TechnologyOption[];
  /** Pre-filled from an imported issue. */
  initial?: { title: string; description: string; codeUrl: string };
}) {
  const { state, pending, onSubmit } = useManualSubmit(createQuickProblemAction);
  const e = state.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormMessage state={state} />
      <Field label="Title" htmlFor="title" required error={e.title} hint="Say what goes wrong, e.g. “CSV export times out after 30 seconds”.">
        <Input id="title" name="title" defaultValue={initial?.title} maxLength={LIMITS.title.max} invalid={!!e.title} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Problem type" htmlFor="categoryId" required error={e.categoryId}>
          <Select id="categoryId" name="categoryId" defaultValue="">
            <option value="" disabled>Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Domain" htmlFor="domainId" required error={e.domainId}>
          <Select id="domainId" name="domainId" defaultValue="">
            <option value="" disabled>Choose…</option>
            {domains.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </Field>
        <Field label="Likely effort" htmlFor="estimatedEffort" required error={e.estimatedEffort}>
          <Select id="estimatedEffort" name="estimatedEffort" defaultValue="UNDER_2_HOURS">
            {Object.entries(EFFORT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
      </div>
      <TechnologyPicker name="technologyIds" options={technologies} defaultSelected={[]} max={LIMITS.technologies.max} error={e.technologyIds} />
      <Field label="What is happening?" htmlFor="description" required error={e.description} hint={`At least ${LIMITS.description.min} characters. Include what you expected.`}>
        <Textarea id="description" name="description" defaultValue={initial?.description} rows={6} maxLength={LIMITS.description.max} invalid={!!e.description} />
      </Field>
      <Field label="Error message or log" htmlFor="currentBehavior" error={e.currentBehavior} hint="Optional. Remove passwords, keys and personal data first.">
        <Textarea id="currentBehavior" name="currentBehavior" rows={4} className="font-mono text-[13px]" maxLength={LIMITS.behavior.max} invalid={!!e.currentBehavior} />
      </Field>
      <Field label="What have you already tried? (including AI tools)" htmlFor="attempted" required error={e.attempted}>
        <Textarea id="attempted" name="attempted" rows={3} maxLength={LIMITS.attempted.max} invalid={!!e.attempted} />
      </Field>
      <Field label="Link to code" htmlFor="codeUrl" error={e.codeUrl} hint="Optional. A repository, gist or minimal example.">
        <Input id="codeUrl" name="codeUrl" defaultValue={initial?.codeUrl} type="url" maxLength={1000} invalid={!!e.codeUrl} placeholder="https://github.com/…" />
      </Field>
      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-2 text-sm">
          <Checkbox name="confirmGuidelines" />
          <span>I follow the content guidelines, and I understand solvers choose the license of their answers.</span>
        </label>
        {e.confirmGuidelines && <p className="text-[13px] text-danger" role="alert">{e.confirmGuidelines}</p>}
      </div>
      <div><Button type="submit" loading={pending}>Post problem</Button></div>
    </form>
  );
}
