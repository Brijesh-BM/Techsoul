"use client";

import { useEffect, useState } from "react";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type { Difficulty, EstimatedEffort } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { DIFFICULTY_LABELS, EFFORT_LABELS, LIMITS } from "@/modules/problems/constants";
import { useFieldErrors } from "./form-context";
import { MarkdownEditor } from "./markdown-editor";

export type DescribeDefaults = {
  title: string;
  summary: string;
  description: string;
  currentBehavior: string;
  expectedBehavior: string;
  attempted: string;
  constraints: string | null;
  difficulty: Difficulty | null;
  estimatedEffort: EstimatedEffort | null;
};

/** Step 2 (Blueprint D.2): guided description sections. */
export function DescribeFields({ problemId, defaults }: { problemId: string; defaults: DescribeDefaults }) {
  const errors = useFieldErrors();
  const e = (name: string) => errors[name];
  return (
    <div className="flex flex-col gap-6">
      <TitleField problemId={problemId} defaultValue={defaults.title} error={e("title")} />

      <CountedField
        name="summary"
        label="Short summary"
        hint="One or two sentences shown on problem cards."
        defaultValue={defaults.summary}
        limits={LIMITS.summary}
        error={e("summary")}
        multiline
      />

      <Field
        label="What is the problem?"
        htmlFor="description"
        required
        error={e("description")}
        hint={`Context, the goal, and what's going wrong. At least ${LIMITS.description.min} characters. Add code and logs in code blocks.`}
      >
        <MarkdownEditor
          id="description"
          name="description"
          defaultValue={defaults.description}
          invalid={!!e("description")}
          maxLength={LIMITS.description.max}
          rows={12}
          placeholder={"## Context\nWhat you're building and why.\n\n## The problem\nWhat goes wrong, when, and how often."}
        />
      </Field>

      <div className="grid gap-6 md:grid-cols-2">
        <Field label="What is currently happening?" htmlFor="currentBehavior" required error={e("currentBehavior")}>
          <Textarea id="currentBehavior" name="currentBehavior" rows={4} defaultValue={defaults.currentBehavior} invalid={!!e("currentBehavior")} maxLength={LIMITS.behavior.max} placeholder="e.g. The API returns 502 after ~30 s under load." />
        </Field>
        <Field label="What should happen instead?" htmlFor="expectedBehavior" required error={e("expectedBehavior")}>
          <Textarea id="expectedBehavior" name="expectedBehavior" rows={4} defaultValue={defaults.expectedBehavior} invalid={!!e("expectedBehavior")} maxLength={LIMITS.behavior.max} placeholder="e.g. Responses under 200 ms at 500 requests/s." />
        </Field>
      </div>

      <Field
        label="What have you already tried?"
        htmlFor="attempted"
        required
        error={e("attempted")}
        hint="Include AI tools you asked and what they suggested. It saves solvers from repeating it."
      >
        <Textarea id="attempted" name="attempted" rows={4} defaultValue={defaults.attempted} invalid={!!e("attempted")} maxLength={LIMITS.attempted.max} />
      </Field>

      <Field label="Constraints" htmlFor="constraints" error={e("constraints")} hint="Optional. Versions, hardware, budget, licensing or anything solvers must respect.">
        <Textarea id="constraints" name="constraints" rows={3} defaultValue={defaults.constraints ?? ""} invalid={!!e("constraints")} maxLength={LIMITS.constraints.max} />
      </Field>

      <div className="grid gap-6 md:grid-cols-2">
        <Field label="Estimated effort" htmlFor="estimatedEffort" required error={e("estimatedEffort")} hint="Your honest guess of how long a good solution takes.">
          <Select id="estimatedEffort" name="estimatedEffort" defaultValue={defaults.estimatedEffort ?? ""} invalid={!!e("estimatedEffort")}>
            <option value="">Choose…</option>
            {Object.entries(EFFORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Difficulty" htmlFor="difficulty" error={e("difficulty")} hint="Optional, your estimate.">
          <Select id="difficulty" name="difficulty" defaultValue={defaults.difficulty ?? ""} invalid={!!e("difficulty")}>
            <option value="">Not sure</option>
            {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </Field>
      </div>
    </div>
  );
}

function CountedField({
  name,
  label,
  hint,
  defaultValue,
  limits,
  error,
  multiline,
  onValue,
}: {
  name: string;
  label: string;
  hint: string;
  defaultValue: string;
  limits: { min: number; max: number };
  error?: string;
  multiline?: boolean;
  onValue?: (v: string) => void;
}) {
  const [value, setValue] = useState(defaultValue);
  const n = value.trim().length;
  const props = {
    id: name,
    name,
    value,
    maxLength: limits.max,
    invalid: !!error,
    "aria-describedby": `${name}-count`,
    onChange: (ev: { target: { value: string } }) => {
      setValue(ev.target.value);
      onValue?.(ev.target.value);
    },
  };
  return (
    <Field label={label} htmlFor={name} required error={error} hint={hint}>
      {multiline ? <Textarea rows={2} {...props} /> : <Input {...props} />}
      <span id={`${name}-count`} className={cn("-mt-1 self-end text-xs tabular-nums", n > 0 && n < limits.min ? "text-warning" : "text-subtle")}>
        {n}/{limits.max}
        {n > 0 && n < limits.min && ` · at least ${limits.min}`}
      </span>
    </Field>
  );
}

type Similar = { id: string; title: string; status: string };

/** Title input with a live "similar problems" panel (Blueprint C10, D.2). */
function TitleField({ problemId, defaultValue, error }: { problemId: string; defaultValue: string; error?: string }) {
  const [query, setQuery] = useState(defaultValue);
  const [results, setResults] = useState<Similar[]>([]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 10) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/problems/similar?q=${encodeURIComponent(q)}&exclude=${encodeURIComponent(problemId)}`, { signal: controller.signal });
        if (res.ok) setResults(((await res.json()) as { results: Similar[] }).results);
      } catch {
        /* aborted or offline: keep the previous list */
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, problemId]);

  const shown = query.trim().length >= 10 ? results : [];

  return (
    <div className="flex flex-col gap-3">
      <CountedField
        name="title"
        label="Title"
        hint="Specific and searchable, e.g. “ESP32 resets when the BME280 is read over I²C at 400 kHz”."
        defaultValue={defaultValue}
        limits={LIMITS.title}
        error={error}
        onValue={setQuery}
      />
      {shown.length > 0 && (
        <div className="rounded-md border border-border bg-surface px-4 py-3" aria-live="polite">
          <p className="text-[13px] font-medium">Similar problems already on Techsoul</p>
          <p className="text-xs text-muted">If one of these is the same problem, consider joining it instead.</p>
          <ul className="mt-2 flex flex-col gap-1">
            {shown.map((p) => (
              <li key={p.id} className="text-[13px]">
                <a href={`/problems/${p.id}`} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-accent">
                  {p.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
