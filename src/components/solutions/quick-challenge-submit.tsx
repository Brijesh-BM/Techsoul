"use client";

import { Play, RotateCcw } from "lucide-react";
import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DotMorphBadge } from "@/components/ui/dot-morph";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { quickSubmitChallengeAction, retryChallengeAction } from "@/modules/runner/actions";
import type { RunnerRuntime } from "@/modules/runner/rules";
import { startSolutionAction } from "@/modules/solutions/actions";

/** Low-friction single-step submission card for built-in practice challenges. */
export function QuickChallengeSubmit({
  problemId,
  entryFile,
  testFile,
  runtime,
}: {
  problemId: string;
  entryFile: string;
  testFile: string;
  runtime: RunnerRuntime;
}) {
  const [state, action, pending] = useActionState(quickSubmitChallengeAction, initialFormState);
  const errors = state.fieldErrors ?? {};

  return (
    <section aria-labelledby="quick-submit-title" className="flex flex-col gap-4 border border-border-strong bg-panel p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="quick-submit-title" className="text-base font-semibold">Quick submit your fix</h2>
            <Badge tone="accent">{runtime === "node" ? "Node.js 22" : "Python 3.12"}</Badge>
          </div>
          <p className="mt-1 text-[13px] text-muted">
            Paste your fixed <code className="font-mono text-foreground">{entryFile}</code>. It will be submitted under MIT and checked against{" "}
            <code className="font-mono text-foreground">{testFile}</code> when the isolated runner is enabled.
          </p>
        </div>
      </div>

      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="problemId" value={problemId} />
        <FormMessage state={state} />
        <Field label={`Fixed ${entryFile}`} htmlFor="quick-code" error={errors.code} required>
          <Textarea
            id="quick-code"
            name="code"
            rows={12}
            spellCheck={false}
            placeholder={runtime === "node" ? `// Paste your fixed ${entryFile} here…` : `# Paste your fixed ${entryFile} here…`}
            className="font-mono text-[13px] leading-relaxed"
            invalid={Boolean(errors.code)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <Field label="Short note (optional)" htmlFor="quick-note" hint="Briefly explain what caused the bug and how you fixed it.">
            <Input id="quick-note" name="note" maxLength={500} placeholder="e.g. Fixed race condition by using atomic check-and-set" />
          </Field>
          <Field label="AI disclosure" htmlFor="quick-ai">
            <Select id="quick-ai" name="aiDisclosure" defaultValue="NONE">
              <option value="NONE">No AI used</option>
              <option value="ASSISTED">AI-assisted</option>
              <option value="SUBSTANTIAL">Substantially AI-generated</option>
            </Select>
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="accent" disabled={pending}>
            <Play aria-hidden />
            {pending ? "Submitting…" : "Submit & check fix"}
          </Button>
          {pending && <DotMorphBadge state="converging" text="Submitting & verifying…" accent />}
          {!pending && <span className="text-xs text-muted">Want to upload files or write a longer breakdown? Use the full editor below.</span>}
        </div>
      </form>

      <form action={startSolutionAction} className="border-t border-border pt-3">
        <input type="hidden" name="problemId" value={problemId} />
        <Button type="submit" variant="ghost" size="sm">Open full solution editor instead</Button>
      </form>
    </section>
  );
}

/** Allows practice-challenge solvers to iterate with a new version instead of getting locked out. */
export function QuickChallengeRetry({
  solutionId,
  entryFile,
  runtime,
  initialCode,
}: {
  solutionId: string;
  entryFile: string;
  runtime: RunnerRuntime;
  initialCode?: string;
}) {
  const [state, action, pending] = useActionState(retryChallengeAction, initialFormState);
  const errors = state.fieldErrors ?? {};

  return (
    <details className="border border-border bg-panel p-4">
      <summary className="cursor-pointer text-sm font-medium">
        Submit an updated version of {entryFile}
      </summary>
      <form action={action} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="solutionId" value={solutionId} />
        <FormMessage state={state} />
        <Field label={`Updated ${entryFile}`} htmlFor="retry-code" error={errors.code} required>
          <Textarea
            id="retry-code"
            name="code"
            rows={10}
            spellCheck={false}
            defaultValue={initialCode ?? ""}
            placeholder={runtime === "node" ? `// Paste your updated ${entryFile}…` : `# Paste your updated ${entryFile}…`}
            className="font-mono text-[13px] leading-relaxed"
            invalid={Boolean(errors.code)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <Field label="What changed? (optional)" htmlFor="retry-note">
            <Input id="retry-note" name="note" maxLength={500} placeholder="e.g. Handled empty input edge case" />
          </Field>
          <Field label="AI disclosure" htmlFor="retry-ai">
            <Select id="retry-ai" name="aiDisclosure" defaultValue="NONE">
              <option value="NONE">No AI used</option>
              <option value="ASSISTED">AI-assisted</option>
              <option value="SUBSTANTIAL">Substantially AI-generated</option>
            </Select>
          </Field>
        </div>
        <div>
          <Button type="submit" variant="secondary" size="sm" disabled={pending}>
            <RotateCcw aria-hidden />
            {pending ? "Submitting…" : "Submit new version & check"}
          </Button>
        </div>
      </form>
    </details>
  );
}
