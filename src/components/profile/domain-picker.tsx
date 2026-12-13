"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { TaxonomyIcon } from "@/components/ui/taxonomy-icon";
import { cn } from "@/lib/cn";

export type DomainOption = { id: string; name: string; icon: string | null };

/** Multi-select domain cards. Submits selected ids as repeated `name` fields. */
export function DomainPicker({
  name,
  options,
  defaultSelected,
  max,
  legend,
  hint,
  error,
}: {
  name: string;
  options: DomainOption[];
  defaultSelected: string[];
  max: number;
  legend: string;
  hint?: string;
  error?: string;
}) {
  const [selected, setSelected] = useState<string[]>(defaultSelected);
  const atMax = selected.length >= max;

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < max ? [...s, id] : s));
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">
        {legend} <span className="font-normal text-muted">({selected.length}/{max})</span>
      </legend>
      {hint && <p className="-mt-1 mb-1 text-[13px] text-muted">{hint}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const checked = selected.includes(option.id);
          const disabled = !checked && atMax;
          return (
            <label
              key={option.id}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors",
                checked ? "border-foreground bg-surface" : "border-border hover:border-border-strong",
                disabled && "cursor-not-allowed opacity-50",
              )}
            >
              <input
                type="checkbox"
                name={name}
                value={option.id}
                checked={checked}
                disabled={disabled}
                onChange={() => toggle(option.id)}
                className="sr-only"
              />
              <TaxonomyIcon name={option.icon} className="size-4 shrink-0 text-muted" />
              <span className="flex-1">{option.name}</span>
              <span
                aria-hidden
                className={cn(
                  "flex size-4 items-center justify-center rounded-sm border",
                  checked ? "border-foreground bg-foreground text-background" : "border-border-strong",
                )}
              >
                {checked && <Check className="size-3" strokeWidth={3} />}
              </span>
            </label>
          );
        })}
      </div>
      {error && <p className="text-[13px] text-danger" role="alert">{error}</p>}
    </fieldset>
  );
}
