"use client";

import { Play } from "lucide-react";
import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { DotMorphBadge } from "@/components/ui/dot-morph";
import { runChallengeCheckAction } from "@/modules/runner/actions";

/** Triggers an automated sandboxed test run against the canonical challenge test suite. */
export function RunnerCheckButton({
  solutionId,
  versionId,
  entryFile,
  enabled,
  disabledReason,
}: {
  solutionId: string;
  versionId: string;
  entryFile: string;
  enabled: boolean;
  disabledReason?: string;
}) {
  const [state, action, pending] = useActionState(runChallengeCheckAction, initialFormState);
  return (
    <section aria-labelledby="runner-title" className="flex flex-col gap-3 border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="runner-title" className="text-sm font-semibold">Automated challenge check</h2>
          <p className="text-[13px] text-muted">
            Runs your <code className="font-mono">{entryFile}</code> snippet against the immutable canonical test suite in an isolated container.
          </p>
        </div>
        <form action={action}>
          <input type="hidden" name="solutionId" value={solutionId} />
          <input type="hidden" name="versionId" value={versionId} />
          <Button type="submit" variant="accent" size="sm" disabled={!enabled || pending}>
            <Play aria-hidden />
            {pending ? "Running tests…" : "Run automated tests"}
          </Button>
        </form>
      </div>
      {pending && <DotMorphBadge cyclePreset="verify" text="Running isolated canonical tests…" accent />}
      {!enabled && disabledReason && <p className="text-xs text-muted">{disabledReason}</p>}
      <FormMessage state={state} />
    </section>
  );
}
