"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { startTransition, useActionState, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/modules/auth/schemas";
import { saveProblemStepAction } from "@/modules/problems/actions";
import { ProblemFormErrors } from "./form-context";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

/**
 * Submits without React's automatic form reset, so a long form never loses what was typed
 * when the server returns an error. The clicked button's name/value is included.
 */
export function useManualSubmit(action: Action) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(e.currentTarget, submitter);
    startTransition(() => formAction(data));
  };
  return { state, pending, onSubmit };
}

const AUTOSAVE_DELAY_MS = 2500;

/**
 * One step of the Post a Problem wizard for an existing draft (Blueprint D.2).
 * Back / Save draft / Continue, plus a silent autosave a few seconds after typing stops.
 */
export function DraftStepForm({
  problemId,
  step,
  autosave = true,
  children,
  after,
}: {
  problemId: string;
  step: number;
  autosave?: boolean;
  children: ReactNode;
  /** Rendered after the fields, outside the form (e.g. the resource manager with its own forms). */
  after?: ReactNode;
}) {
  const formId = useId();
  const { state, pending, onSubmit } = useManualSubmit(saveProblemStepAction);
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => () => clearTimeout(timer.current), []);

  const scheduleAutosave = () => {
    if (!autosave) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (!formRef.current) return;
      const data = new FormData(formRef.current);
      data.set("intent", "autosave");
      setSaveStatus("saving");
      try {
        const result = await saveProblemStepAction(initialFormState, data);
        setSaveStatus(result.ok ? "saved" : "error");
      } catch {
        setSaveStatus("error");
      }
    }, AUTOSAVE_DELAY_MS);
  };

  return (
    <ProblemFormErrors.Provider value={state.fieldErrors ?? {}}>
      <div className="flex flex-col gap-8">
        <form
          id={formId}
          ref={formRef}
          onSubmit={(e) => {
            clearTimeout(timer.current);
            onSubmit(e);
          }}
          onInput={scheduleAutosave}
          onChange={scheduleAutosave}
          noValidate
          className="flex flex-col gap-8"
        >
          <input type="hidden" name="problemId" value={problemId} />
          <input type="hidden" name="step" value={step} />
          <FormMessage state={state} />
          {children}
        </form>
        {after}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <div>
            {step > 1 && (
              <Button type="submit" form={formId} name="intent" value="back" variant="ghost" disabled={pending}>
                <ArrowLeft aria-hidden /> Back
              </Button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <AutosaveStatus status={saveStatus} />
            <Button type="submit" form={formId} name="intent" value="save" variant="secondary" disabled={pending}>
              Save draft
            </Button>
            <Button type="submit" form={formId} name="intent" value="next" loading={pending}>
              Continue <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>
      </div>
    </ProblemFormErrors.Provider>
  );
}

function AutosaveStatus({ status }: { status: "idle" | "saving" | "saved" | "error" }) {
  if (status === "idle") return null;
  return (
    <span className="flex items-center gap-1 text-xs text-muted" role="status">
      {status === "saving" && "Saving…"}
      {status === "saved" && (
        <>
          <Check className="size-3.5 text-success" aria-hidden /> Draft saved
        </>
      )}
      {status === "error" && <span className="text-danger">Not saved — check the fields</span>}
    </span>
  );
}
