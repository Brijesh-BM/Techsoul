"use client";

import { Award, Check, Globe, RotateCcw, X } from "lucide-react";
import { useActionState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import type { CriterionResult } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import {
  appealAction,
  closeProblemAction,
  honorableMentionAction,
  publishSolutionAction,
  reactivateProblemAction,
  reopenProblemAction,
  respondAppealAction,
  reviewSolutionAction,
} from "@/modules/reviews/actions";
import { CLOSE_REASONS, REVIEW_LIMITS } from "@/modules/reviews/rules";
import { RESULT_LABELS } from "@/modules/solutions/rules";

type Row = { text: string; required: boolean; evidence: string[]; selfResult: CriterionResult | null; selfNote: string | null; result: CriterionResult | null; note: string | null };

/** The creator's scorecard and decision (Blueprint D.6). Judged against the criteria, never other entries. */
export function ReviewPanel({ solutionId, rows }: { solutionId: string; rows: Row[] }) {
  const [state, action, pending] = useActionState(reviewSolutionAction, initialFormState);
  const e = state.fieldErrors ?? {};
  const typed = state.values ?? {};
  return (
    <section aria-labelledby="review-title" className="flex flex-col gap-4 rounded-lg border border-border-strong p-4 sm:p-5">
      <div>
        <h2 id="review-title" className="text-base font-semibold">Your review</h2>
        <p className="text-[13px] text-muted">
          Assess each acceptance criterion, then decide. Accepting needs every criterion assessed, and a written reason if any is
          not fully met; rejecting needs at least one “Not met” and {REVIEW_LIMITS.rejectFeedback}+ characters of feedback. The
          solver can appeal a rejection once.
        </p>
      </div>
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="solutionId" value={solutionId} />
        <FormMessage state={state} />
        <ol className={cn("flex flex-col gap-3", e.scorecard && "rounded-md ring-1 ring-danger")} aria-label="Scorecard">
          {rows.map((r, i) => (
            <li key={i} className="flex flex-col gap-2 rounded-md border border-border p-3">
              <p className="text-sm">
                <span className="mr-2 font-mono text-xs text-muted">{i + 1}.</span>
                {r.text}
                {!r.required && <span className="ml-2 text-xs text-muted">(optional)</span>}
              </p>
              <p className="text-xs text-muted">{r.evidence.length ? `Evidence offered: ${r.evidence.join(", ")}` : "No evidence linked to this criterion."}</p>
              <p className="text-xs text-muted">
                Solver’s self-check: {r.selfResult ? RESULT_LABELS[r.selfResult] : "—"}
                {r.selfNote && ` · “${r.selfNote}”`}
              </p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`Your assessment of criterion ${i + 1}`}>
                {(Object.keys(RESULT_LABELS) as CriterionResult[]).map((v) => (
                  <label key={v} className="cursor-pointer rounded-sm border border-border px-2.5 py-1 text-[13px] has-[:checked]:border-foreground has-[:checked]:bg-surface has-[:checked]:font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/10">
                    <input type="radio" name={`sc.${i}`} value={v} defaultChecked={(typed[`sc.${i}`] ?? r.result) === v} className="sr-only" />
                    {RESULT_LABELS[v]}
                  </label>
                ))}
              </div>
              <Input name={`scn.${i}`} aria-label={`Comment on criterion ${i + 1}`} placeholder="Optional comment" defaultValue={typed[`scn.${i}`] ?? r.note ?? ""} maxLength={500} />
            </li>
          ))}
        </ol>
        {e.scorecard && <p className="text-[13px] text-danger" role="alert">{e.scorecard}</p>}
        <Field label="Feedback to the solver" htmlFor="feedback" error={e.feedback} hint="Required when requesting changes or rejecting. Be specific and kind.">
          <Textarea id="feedback" name="feedback" rows={4} maxLength={REVIEW_LIMITS.feedbackMax} invalid={!!e.feedback} defaultValue={typed.feedback} />
        </Field>
        <AcceptUnmetBox error={e.acceptUnmet} checked={typed.acceptUnmet === "on"} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" name="decision" value="ACCEPT" variant="accent" disabled={pending}><Check aria-hidden /> Accept solution</Button>
          <Button type="submit" name="decision" value="REQUEST_CHANGES" variant="secondary" disabled={pending}><RotateCcw aria-hidden /> Request changes</Button>
          <Button type="submit" name="decision" value="REJECT" variant="danger" disabled={pending}><X aria-hidden /> Reject</Button>
        </div>
        <p className="text-xs text-muted">Accepting resolves the problem, grants you the solver’s chosen license and marks other pending solutions “Not selected”.</p>
      </form>
    </section>
  );
}

/** Only matters when accepting work that doesn't fully meet every criterion. */
function AcceptUnmetBox({ error, checked }: { error?: string; checked: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-start gap-2 text-[13px]">
        <Checkbox name="acceptUnmet" defaultChecked={checked} />
        <span>Accept even though some criteria are not fully met. My written reason is recorded with the decision.</span>
      </label>
      {error && <p className="text-[13px] text-danger" role="alert">{error}</p>}
    </div>
  );
}

export function HonorableMentionForm({ solutionId, given, note }: { solutionId: string; given: boolean; note: string | null }) {
  const [state, action, pending] = useActionState(honorableMentionAction, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-2 rounded-md bg-surface p-3">
      <input type="hidden" name="solutionId" value={solutionId} />
      <input type="hidden" name="give" value={given ? "0" : "1"} />
      <FormMessage state={state} />
      {!given && <Input name="note" aria-label="Honorable mention note" placeholder="Optional note, e.g. “Great root-cause analysis”" maxLength={REVIEW_LIMITS.honorableNote} />}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" variant={given ? "ghost" : "secondary"} loading={pending}>
          <Award aria-hidden /> {given ? "Remove honorable mention" : "Give honorable mention"}
        </Button>
        {given && note && <span className="text-[13px] text-muted">“{note}”</span>}
        <span className="text-xs text-muted">Recognises valuable work that wasn’t accepted (+25 reputation).</span>
      </div>
    </form>
  );
}

export function AppealForm({ solutionId }: { solutionId: string }) {
  const [state, action, pending] = useActionState(appealAction, initialFormState);
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="flex flex-col gap-3 rounded-md border border-border p-4">
      <input type="hidden" name="solutionId" value={solutionId} />
      <FormMessage state={{ ...state, fieldErrors: undefined }} />
      <Field label="Appeal the rejection" htmlFor="reason" error={state.fieldErrors?.reason} hint="Once, within 7 days. Explain which criteria you believe are met and why.">
        <Textarea id="reason" name="reason" rows={3} maxLength={3000} />
      </Field>
      <div><Button type="submit" size="sm" variant="secondary" loading={pending}>Send appeal</Button></div>
    </form>
  );
}

export function AppealResponseForm({ solutionId, reason }: { solutionId: string; reason: string }) {
  const [state, action, pending] = useActionState(respondAppealAction, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-3 rounded-lg border border-warning-border bg-warning-surface p-4">
      <input type="hidden" name="solutionId" value={solutionId} />
      <p className="text-sm font-medium">The solver appealed your rejection</p>
      <p className="text-sm whitespace-pre-wrap">“{reason}”</p>
      <FormMessage state={{ ...state, fieldErrors: undefined }} />
      <Field label="Your response" htmlFor="response" error={state.fieldErrors?.response}>
        <Textarea id="response" name="response" rows={3} maxLength={3000} defaultValue={state.values?.response} />
      </Field>
      <AcceptUnmetBox error={state.fieldErrors?.acceptUnmet} checked={state.values?.acceptUnmet === "on"} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="outcome" value="uphold" size="sm" variant="secondary" disabled={pending}>Uphold rejection</Button>
        <Button type="submit" name="outcome" value="changes" size="sm" variant="secondary" disabled={pending}>Request changes instead</Button>
        <Button type="submit" name="outcome" value="accept" size="sm" variant="accent" disabled={pending}>Accept the solution</Button>
      </div>
    </form>
  );
}

export function PublishToggle({ solutionId, published }: { solutionId: string; published: boolean }) {
  const [state, action, pending] = useActionState(publishSolutionAction, initialFormState);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3 rounded-md bg-surface px-4 py-3">
      <input type="hidden" name="solutionId" value={solutionId} />
      <input type="hidden" name="publish" value={published ? "0" : "1"} />
      <Globe className="size-4 text-muted" aria-hidden />
      <span className="flex-1 text-sm">
        {published ? "Your solution is public under the license you chose." : "Publish your solution so others can learn from it (default: private)."}
      </span>
      <Button type="submit" size="sm" variant={published ? "ghost" : "secondary"} loading={pending}>{published ? "Unpublish" : "Publish my solution"}</Button>
      {state.message && <span className="w-full text-[13px] text-muted" role="status">{state.message}</span>}
    </form>
  );
}

/** Creator controls on the problem page (D.11, E.1): close with a reason, or reopen. */
export function CloseProblemForm({ problemId }: { problemId: string }) {
  const [state, action, pending] = useActionState(closeProblemAction, initialFormState);
  return (
    <details className="rounded-md border border-border px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium">Close this problem without accepting a solution</summary>
      <form action={action} className="mt-3 flex flex-col gap-3">
        <input type="hidden" name="problemId" value={problemId} />
        <FormMessage state={{ ...state, fieldErrors: undefined }} />
        <div className="grid gap-3 sm:grid-cols-[16rem_1fr]">
          <Field label="Reason" htmlFor="close-reason" error={state.fieldErrors?.reason}>
            <Select id="close-reason" name="reason" defaultValue="">
              <option value="" disabled>Choose…</option>
              {Object.entries(CLOSE_REASONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
          <Field label="Note" htmlFor="close-note" error={state.fieldErrors?.note}>
            <Input id="close-note" name="note" maxLength={REVIEW_LIMITS.closeNote} placeholder="Optional (required for “Other”)" />
          </Field>
        </div>
        <p className="text-xs text-muted">Pending solutions become “Not selected” and their solvers are told. If solutions were submitted, this counts in your track record.</p>
        <div><Button type="submit" size="sm" variant="danger" loading={pending}>Close problem</Button></div>
      </form>
    </details>
  );
}

export function ReopenProblemForm({ problemId }: { problemId: string }) {
  const [state, action, pending] = useActionState(reopenProblemAction, initialFormState);
  return (
    <form action={action} className="inline-flex items-center gap-2">
      <input type="hidden" name="problemId" value={problemId} />
      <Button type="submit" size="sm" variant="secondary" loading={pending}>Reopen problem</Button>
      {state.message && !state.ok && <span className="text-[13px] text-danger">{state.message}</span>}
    </form>
  );
}

export function ReactivateProblemForm({ problemId }: { problemId: string }) {
  const [state, action, pending] = useActionState(reactivateProblemAction, initialFormState);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3 rounded-lg border border-warning-border bg-warning-surface px-4 py-3 text-sm">
      <input type="hidden" name="problemId" value={problemId} />
      <span className="flex-1">This problem is <strong>stale</strong>: solutions waited 30 days without a review. Reactivate it and review them.</span>
      <Button type="submit" size="sm" loading={pending}>Reactivate</Button>
      {state.message && !state.ok && <span className="w-full text-[13px] text-danger">{state.message}</span>}
    </form>
  );
}
