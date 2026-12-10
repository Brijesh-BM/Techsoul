"use client";

import { CircleCheck, CircleDashed, CircleX, KeyRound } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Alert } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/form";
import { publishProblemAction } from "@/modules/problems/actions";
import type { QualityReport } from "@/modules/problems/quality";

/** Step 5 (Blueprint D.2): automatic quality checklist, secret warning, confirmation, publish. */
export function PublishPanel({
  problemId,
  report,
  goesToModeration,
  moderationNote,
}: {
  problemId: string;
  report: QualityReport;
  goesToModeration: boolean;
  moderationNote: string | null;
}) {
  const [state, action, pending] = useActionState(publishProblemAction, initialFormState);
  const required = report.items.filter((i) => i.level === "required");
  const suggestions = report.items.filter((i) => i.level === "suggestion");

  return (
    <div className="flex flex-col gap-6">
      {moderationNote && (
        <Alert tone="warning" title="A moderator asked for a few changes">
          <p className="whitespace-pre-wrap">{moderationNote}</p>
        </Alert>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="checklist-title">
        <h2 id="checklist-title" className="text-sm font-medium">Quality checklist</h2>
        <ul className="flex flex-col gap-2">
          {required.map((i) => (
            <li key={i.id} className="flex items-start gap-2.5 text-sm">
              {i.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-label="Done" /> : <CircleX className="mt-0.5 size-4 shrink-0 text-danger" aria-label="Missing" />}
              <span>
                {i.label}
                {!i.ok && (
                  <>
                    {" · "}
                    <Link href={`/problems/${problemId}/edit?step=${i.step}`} className="font-medium underline underline-offset-2">Fix in step {i.step}</Link>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
        {suggestions.some((i) => !i.ok) && (
          <>
            <h3 className="mt-2 text-[13px] font-medium text-muted">Suggestions</h3>
            <ul className="flex flex-col gap-2">
              {suggestions.filter((i) => !i.ok).map((i) => (
                <li key={i.id} className="flex items-start gap-2.5 text-sm text-muted">
                  <CircleDashed className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                  <span>
                    {i.label}
                    {" · "}
                    <Link href={`/problems/${problemId}/edit?step=${i.step}`} className="underline underline-offset-2">Step {i.step}</Link>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {report.secrets.length > 0 && (
        <Alert tone="warning" title="This might contain a password, key or token">
          <p>
            We found something that looks like a secret in:{" "}
            {[...new Set(report.secrets.map((s) => `${s.field} (${s.label.toLowerCase()})`))].join(", ")}. Problems are
            public — remove or replace it with a placeholder, and rotate the credential if it is real.
          </p>
        </Alert>
      )}

      <form action={action} className="flex flex-col gap-4 rounded-md border border-border p-4">
        <input type="hidden" name="problemId" value={problemId} />
        <FormMessage state={state} />
        <label className="flex items-start gap-3 text-sm">
          <Checkbox name="confirmGuidelines" className="mt-0.5" aria-invalid={!!state.fieldErrors?.confirmGuidelines} />
          <span>
            I confirm this problem follows the content guidelines, contains no confidential data I’m not allowed to share,
            and I understand that solvers keep the rights to their solutions unless I accept one, when I receive the
            license they chose (<Link href="/terms" className="underline underline-offset-2" target="_blank">Terms</Link>).
          </span>
        </label>
        {state.fieldErrors?.confirmGuidelines && <p className="text-[13px] text-danger" role="alert">{state.fieldErrors.confirmGuidelines}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={pending} disabled={!report.canPublish}>
            {goesToModeration ? "Submit for review" : "Publish problem"}
          </Button>
          <p className="text-[13px] text-muted">
            {goesToModeration
              ? "Your first problem is checked by a moderator before it goes public — usually within a day."
              : "It goes public immediately."}
          </p>
        </div>
        {report.secrets.length > 0 && (
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <KeyRound className="size-3.5" aria-hidden /> The secret warning doesn’t block publishing — please double-check.
          </p>
        )}
      </form>
    </div>
  );
}
