"use client";

import { SectionTitle } from "@/components/ui/page-header";
import { Check, CircleCheck, CircleX, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { MarkdownEditor } from "@/components/problems/markdown-editor";
import { useManualSubmit } from "@/components/problems/step-form";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import type { AiDisclosure, CriterionResult, HelpLevel } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { HELP_LEVELS } from "@/modules/problems/constants";
import { saveSolutionAction } from "@/modules/solutions/actions";
import { AI_DISCLOSURE, evaluateSolution, RESULT_LABELS, SOLUTION_LIMITS as L } from "@/modules/solutions/rules";
import { initialFormState } from "@/components/forms/form-message";

type License = { id: string; name: string; summary: string; url: string | null };

export type EditorDefaults = {
  title: string;
  summary: string;
  explanation: string;
  instructions: string | null;
  noEvidenceReason: string | null;
  aiDisclosure: AiDisclosure | null;
  licenseId: string | null;
  changeNote: string | null;
  selfCheck: { result: CriterionResult | null; note: string | null }[];
};

const AUTOSAVE_MS = 2500;

/** Solution editor (Blueprint D.5): draft autosaved and private to the solver until submitted. */
export function SolutionEditor({
  solutionId,
  versionNumber,
  helpLevel,
  criteria,
  licenses,
  artifacts,
  defaults,
  children,
}: {
  solutionId: string;
  versionNumber: number;
  helpLevel: HelpLevel | null;
  criteria: string[];
  licenses: License[];
  /** Current artifacts (for the live checklist). */
  artifacts: { isEvidence: boolean }[];
  defaults: EditorDefaults;
  /** The artifact manager, rendered between sections (outside this form). */
  children: React.ReactNode;
}) {
  const { state, pending, onSubmit } = useManualSubmit(saveSolutionAction);
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [snapshot, setSnapshot] = useState(() => defaults);
  const errors = state.fieldErrors ?? {};
  const formId = `solution-${solutionId}`;

  useEffect(() => () => clearTimeout(timer.current), []);

  const readForm = () => {
    if (!formRef.current) return;
    const f = new FormData(formRef.current);
    const g = (k: string) => (f.get(k) as string | null) ?? "";
    setSnapshot({
      title: g("title"),
      summary: g("summary"),
      explanation: g("explanation"),
      instructions: g("instructions") || null,
      noEvidenceReason: g("noEvidenceReason") || null,
      aiDisclosure: (g("aiDisclosure") || null) as AiDisclosure | null,
      licenseId: g("licenseId") || null,
      changeNote: g("changeNote") || null,
      selfCheck: criteria.map((_, i) => ({ result: (g(`sc.${i}`) || null) as CriterionResult | null, note: g(`scn.${i}`) || null })),
    });
  };

  const onChange = () => {
    readForm();
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (!formRef.current) return;
      const data = new FormData(formRef.current);
      data.set("intent", "autosave");
      setSaved("saving");
      try {
        setSaved((await saveSolutionAction(initialFormState, data)).ok ? "saved" : "error");
      } catch {
        setSaved("error");
      }
    }, AUTOSAVE_MS);
  };

  const report = useMemo(
    () =>
      evaluateSolution(
        { ...snapshot, versionNumber, artifacts, selfCheck: snapshot.selfCheck.map((s) => s.result) },
        { helpLevel, criteriaCount: criteria.length },
      ),
    [snapshot, versionNumber, artifacts, helpLevel, criteria.length],
  );
  const needsInstructions = helpLevel === "COMPLETE_IMPLEMENTATION";
  const needsEvidence = helpLevel === "TECHNICAL_SOLUTION" || helpLevel === "COMPLETE_IMPLEMENTATION";

  return (
    <div className="flex flex-col gap-10">
      <form id={formId} ref={formRef} onSubmit={(e) => { clearTimeout(timer.current); onSubmit(e); }} onInput={onChange} onChange={onChange} noValidate className="flex flex-col gap-10">
        <input type="hidden" name="solutionId" value={solutionId} />
        <FormMessage state={state} />

        <Section title="Basics">
          <Field label="Title" htmlFor="title" required error={errors.title} hint={`${L.title.min}–${L.title.max} characters.`}>
            <Input id="title" name="title" defaultValue={defaults.title} maxLength={L.title.max} invalid={!!errors.title} />
          </Field>
          <Field label="Summary" htmlFor="summary" required error={errors.summary} hint="Shown on the solution card. What did you do, and what does it achieve?">
            <Textarea id="summary" name="summary" rows={2} defaultValue={defaults.summary} maxLength={L.summary.max} invalid={!!errors.summary} />
          </Field>
          <Field label="Explanation and approach" htmlFor="explanation" required error={errors.explanation} hint="The root cause or reasoning, the approach, important decisions and limitations.">
            <MarkdownEditor id="explanation" name="explanation" defaultValue={defaults.explanation} maxLength={L.explanation.max} rows={12} invalid={!!errors.explanation} />
          </Field>
        </Section>

        <Section title={needsInstructions ? "Run / reproduction instructions" : "Run / reproduction instructions (optional)"}>
          <Field label="Instructions" htmlFor="instructions" required={needsInstructions} error={errors.instructions} hint="Dependencies, installation, commands to run and test, environment and the expected output.">
            <MarkdownEditor id="instructions" name="instructions" defaultValue={defaults.instructions ?? ""} maxLength={L.instructions.max} rows={8} invalid={!!errors.instructions} />
          </Field>
        </Section>
      </form>

      <Section title="Artifacts and evidence">
        <p className="-mt-2 text-[13px] text-muted">
          Files, links (GitHub, Colab, Figma, Hugging Face…) and code. Mark test output, metrics, screenshots or demos as
          <strong className="font-medium text-foreground"> evidence</strong>.
          {needsEvidence && " This problem asks for evidence, or a reason why it isn't possible."}
        </p>
        {children}
        {needsEvidence && (
          <Field label="No evidence possible? Explain why" htmlFor="noEvidenceReason" error={errors.noEvidenceReason}>
            <Textarea id="noEvidenceReason" name="noEvidenceReason" form={formId} rows={2} defaultValue={defaults.noEvidenceReason ?? ""} maxLength={L.noEvidenceReason.max} onInput={onChange} />
          </Field>
        )}
      </Section>

      <Section title="Self-check against the acceptance criteria">
        <p className="-mt-2 text-[13px] text-muted">Be honest — the creator reviews against these same criteria.</p>
        <ol className="flex flex-col gap-4">
          {criteria.map((c, i) => (
            <li key={i} className="flex flex-col gap-2 rounded-md border border-border p-3">
              <p className="text-sm"><span className="mr-2 font-mono text-xs text-muted">{i + 1}.</span>{c}</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`Criterion ${i + 1}`}>
                {(Object.keys(RESULT_LABELS) as CriterionResult[]).map((r) => (
                  <label key={r} className={cn("cursor-pointer rounded-sm border px-2.5 py-1 text-[13px] has-[:checked]:border-foreground has-[:checked]:bg-surface has-[:checked]:font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/10", "border-border")}>
                    <input type="radio" form={formId} name={`sc.${i}`} value={r} defaultChecked={defaults.selfCheck[i]?.result === r} onChange={onChange} className="sr-only" />
                    {RESULT_LABELS[r]}
                  </label>
                ))}
              </div>
              <Input form={formId} name={`scn.${i}`} aria-label={`Note for criterion ${i + 1}`} placeholder="Optional note (e.g. measured 0.83 on the validation set)" defaultValue={defaults.selfCheck[i]?.note ?? ""} maxLength={L.assessmentNote.max} onInput={onChange} />
            </li>
          ))}
        </ol>
      </Section>

      <Section title="AI use and license">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">AI-use disclosure<span className="ml-0.5 text-muted">*</span></legend>
          {(Object.keys(AI_DISCLOSURE) as AiDisclosure[]).map((k) => (
            <label key={k} className="flex items-start gap-3 text-sm">
              <input type="radio" form={formId} name="aiDisclosure" value={k} defaultChecked={defaults.aiDisclosure === k} onChange={onChange} className="mt-1 accent-foreground" />
              <span><span className="font-medium">{AI_DISCLOSURE[k].label}</span> — <span className="text-muted">{AI_DISCLOSURE[k].description}</span></span>
            </label>
          ))}
        </fieldset>
        <Field label="License granted if your solution is accepted" htmlFor="licenseId" required error={errors.licenseId} hint="You keep all rights unless your solution is accepted. The creator may view it only to evaluate it.">
          <Select id="licenseId" name="licenseId" form={formId} defaultValue={defaults.licenseId ?? ""} onChange={onChange}>
            <option value="">Choose…</option>
            {licenses.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
        </Field>
        <ul className="flex flex-col gap-1 text-[13px] text-muted">
          {licenses.map((l) => (
            <li key={l.id}>
              <strong className="font-medium text-foreground">{l.name}:</strong> {l.summary}{" "}
              {l.url && <a href={l.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Full text</a>}
            </li>
          ))}
        </ul>
      </Section>

      {versionNumber > 1 && (
        <Section title={`What changed in version ${versionNumber}`}>
          <Field label="Change note" htmlFor="changeNote" required error={errors.changeNote} hint="Shown to the creator with the new version.">
            <Textarea id="changeNote" name="changeNote" form={formId} rows={3} defaultValue={defaults.changeNote ?? ""} maxLength={L.changeNote.max} onInput={onChange} />
          </Field>
        </Section>
      )}

      <Section title="Submit">
        <ul className="flex flex-col gap-1.5" aria-label="Submission checklist">
          {report.items.map((i) => (
            <li key={i.id} className="flex items-start gap-2 text-sm">
              {i.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-label="Done" /> : <CircleX className="mt-0.5 size-4 shrink-0 text-danger" aria-label="Missing" />}
              {i.label}
            </li>
          ))}
        </ul>
        <p className="text-[13px] text-muted">
          Help requested: <strong className="font-medium text-foreground">{helpLevel ? HELP_LEVELS[helpLevel].label : "Not specified"}</strong>.
          After submitting, your solution is <strong className="font-medium text-foreground">sealed</strong>: only you and the
          creator can see it. If it’s accepted on a public problem, it becomes public, including its files. You can unpublish it anytime.
        </p>
        <label className="flex items-start gap-3 text-sm">
          <Checkbox name="confirmTerms" form={formId} className="mt-0.5" />
          <span>
            I confirm this is my own work (with AI use disclosed above), and I grant the selected license to the creator only if
            my solution is accepted (<Link href="/terms" target="_blank" className="underline underline-offset-2">Terms</Link>).
          </span>
        </label>
        {errors.confirmTerms && <p className="text-[13px] text-danger" role="alert">{errors.confirmTerms}</p>}
        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
          <Button type="submit" form={formId} name="intent" value="submit" loading={pending} disabled={!report.canSubmit}>
            <Send aria-hidden /> {versionNumber > 1 ? `Submit version ${versionNumber}` : "Submit solution"}
          </Button>
          <Button type="submit" form={formId} name="intent" value="save" variant="secondary" disabled={pending}>Save draft</Button>
          <span className="text-xs text-muted" role="status">
            {saved === "saving" && "Saving…"}
            {saved === "saved" && <span className="inline-flex items-center gap-1"><Check className="size-3.5 text-success" aria-hidden /> Draft saved</span>}
            {saved === "error" && <span className="text-danger">Not saved — check the fields</span>}
          </span>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t border-border pt-8 first:border-t-0 first:pt-0">
      <SectionTitle>{title}</SectionTitle>
      {children}
    </section>
  );
}
