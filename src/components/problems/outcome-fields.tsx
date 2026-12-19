"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type { HelpLevel } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { COMPLETE_IMPLEMENTATION_MIN_TRUST, HELP_LEVELS, LIMITS, REVIEW_COMMITMENT_DAYS } from "@/modules/problems/constants";
import { useFieldErrors } from "./form-context";

type CriterionDefault = { id: string; text: string; required: boolean };

export type OutcomeDefaults = {
  expectedOutcome: string;
  criteria: CriterionDefault[];
  reviewWithinDays: number | null;
  helpLevel: HelpLevel | null;
  deadline: string; // YYYY-MM-DD or ""
};

/** Step 4 (Blueprint D.2): expected outcome, acceptance criteria (the review scorecard), help level, deadline. */
export function OutcomeFields({ defaults, trustLevel }: { defaults: OutcomeDefaults; trustLevel: number }) {
  const errors = useFieldErrors();
  const [helpLevel, setHelpLevel] = useState<HelpLevel | null>(defaults.helpLevel);
  const canRequestImplementation = trustLevel >= COMPLETE_IMPLEMENTATION_MIN_TRUST;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex flex-col gap-6">
      <Field
        label="Expected outcome"
        htmlFor="expectedOutcome"
        required
        error={errors.expectedOutcome}
        hint="What should a successful solution achieve? e.g. “Fix the crash”, “Reach 80% mAP”, “Cut p95 latency below 200 ms”."
      >
        <Textarea id="expectedOutcome" name="expectedOutcome" rows={3} defaultValue={defaults.expectedOutcome} invalid={!!errors.expectedOutcome} maxLength={LIMITS.expectedOutcome.max} />
      </Field>

      <CriteriaEditor defaults={defaults.criteria} error={errors.criteria} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">
          Type of help required<span className="ml-0.5 text-muted" aria-hidden>*</span>
        </legend>
        <p className="-mt-1 text-[13px] text-muted">This sets expectations; solvers can still submit any format.</p>
        <div className="grid gap-2 md:grid-cols-3">
          {(Object.keys(HELP_LEVELS) as HelpLevel[]).map((level) => {
            const locked = level === "COMPLETE_IMPLEMENTATION" && !canRequestImplementation && helpLevel !== level;
            return (
              <label
                key={level}
                className={cn(
                  "flex flex-col gap-1 rounded-md border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/10",
                  helpLevel === level ? "border-foreground bg-surface" : "border-border hover:border-border-strong",
                  locked ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                )}
              >
                <input type="radio" name="helpLevel" value={level} checked={helpLevel === level} disabled={locked} onChange={() => setHelpLevel(level)} className="sr-only" />
                <span className="text-sm font-medium">{HELP_LEVELS[level].label}</span>
                <span className="text-[13px] leading-snug text-muted">{HELP_LEVELS[level].description}</span>
                {level === "COMPLETE_IMPLEMENTATION" && !canRequestImplementation && (
                  <span className="text-xs text-subtle">Unlocks after your first approved problem and 7 days on Techsoul.</span>
                )}
              </label>
            );
          })}
        </div>
        {errors.helpLevel && <p className="text-[13px] text-danger" role="alert">{errors.helpLevel}</p>}
      </fieldset>

      <Field
        label="I will review submissions within"
        htmlFor="reviewWithinDays"
        hint="Optional. Solvers see this promise before they start, and late reviews are shown on the problem."
        className="max-w-xs"
      >
        <Select id="reviewWithinDays" name="reviewWithinDays" defaultValue={defaults.reviewWithinDays ?? ""}>
          <option value="">No promise</option>
          {REVIEW_COMMITMENT_DAYS.map((d) => <option key={d} value={d}>{d} days</option>)}
        </Select>
      </Field>

      <Field
        label="Accepting solutions until"
        htmlFor="deadline"
        error={errors.deadline}
        hint="Optional. Without a deadline the problem stays open until it is resolved or closed."
        className="max-w-xs"
      >
        <Input id="deadline" name="deadline" type="date" min={today} defaultValue={defaults.deadline} invalid={!!errors.deadline} />
      </Field>
    </div>
  );
}

let nextKey = 0;

/** 1–10 checklist items; these become the review scorecard in Phase 6. */
function CriteriaEditor({ defaults, error }: { defaults: CriterionDefault[]; error?: string }) {
  const [items, setItems] = useState(() => (defaults.length ? defaults : [{ id: "", text: "", required: true }]).map((c) => ({ ...c, key: nextKey++ })));

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-medium">
        Acceptance criteria<span className="ml-0.5 text-muted" aria-hidden>*</span>{" "}
        <span className="font-normal text-muted">({items.length}/{LIMITS.criteria.max})</span>
      </legend>
      <p className="-mt-1 text-[13px] text-muted">
        How you will judge solutions. Make each one checkable, e.g. “All tests in <code className="font-mono">tests/api</code> pass” or
        “mAP@0.5 ≥ 0.80 on the provided validation set”.
      </p>
      <ol className="flex flex-col gap-2">
        {items.map((item, i) => (
          <li key={item.key} className="flex items-center gap-2">
            <span className="w-5 shrink-0 text-right font-mono text-xs text-muted">{i + 1}.</span>
            <input type="hidden" name="criterionId" value={item.id} />
            <Input
              name="criteria"
              aria-label={`Acceptance criterion ${i + 1}`}
              value={item.text}
              maxLength={LIMITS.criterion.max}
              invalid={!!error}
              onChange={(e) => setItems((list) => list.map((x) => (x.key === item.key ? { ...x, text: e.target.value } : x)))}
            />
            <Select
              name="criterionRequired"
              aria-label={`Criterion ${i + 1} is required or optional`}
              className="w-32 shrink-0"
              value={item.required ? "1" : "0"}
              onChange={(e) => setItems((list) => list.map((x) => (x.key === item.key ? { ...x, required: e.target.value === "1" } : x)))}
            >
              <option value="1">Required</option>
              <option value="0">Optional</option>
            </Select>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Remove criterion ${i + 1}`}
              disabled={items.length === 1}
              onClick={() => setItems((list) => list.filter((x) => x.key !== item.key))}
            >
              <X aria-hidden />
            </Button>
          </li>
        ))}
      </ol>
      {items.length < LIMITS.criteria.max && (
        <div>
          <Button type="button" variant="secondary" size="sm" onClick={() => setItems((list) => [...list, { key: nextKey++, id: "", text: "", required: true }])}>
            <Plus aria-hidden /> Add criterion
          </Button>
        </div>
      )}
      {error && <p className="text-[13px] text-danger" role="alert">{error}</p>}
    </fieldset>
  );
}
