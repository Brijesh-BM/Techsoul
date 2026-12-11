"use client";

import { Eye, Hammer, Users } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { followProblemAction, leaveProblemAction, startWorkingAction, stillWorkingAction } from "@/modules/workspace/actions";
import { INACTIVE_AFTER_DAYS, LIMITS } from "@/modules/workspace/rules";

export type ViewerParticipation = {
  kind: "INTERESTED" | "WORKING";
  etaAt: Date | null;
  planNote: string | null;
  inactive: boolean;
  requirementsChangedSinceStart: boolean;
} | null;

const dateInput = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/**
 * Participation controls (v1 §8.3, Blueprint D.4): "I'm interested" follows; "Start working"
 * declares a non-exclusive attempt with an optional ETA and a plan only the creator sees.
 */
export function ParticipationPanel({
  problemId,
  workingCount,
  interestedCount,
  participation,
  viewer,
  joinable,
}: {
  problemId: string;
  workingCount: number;
  interestedCount: number;
  participation: ViewerParticipation;
  viewer: "anonymous" | "unverified" | "creator" | "member";
  joinable: boolean;
}) {
  const [planOpen, setPlanOpen] = useState(false);
  const [followState, follow, following] = useActionState(followProblemAction, initialFormState);
  const [workState, work, working] = useActionState(startWorkingAction, initialFormState);
  const [leaveState, leave, leaving] = useActionState(leaveProblemAction, initialFormState);
  const [activeState, stillActive, touching] = useActionState(stillWorkingAction, initialFormState);
  const isWorking = participation?.kind === "WORKING";

  // Close the plan form once it saved; keep it open (with errors) otherwise.
  useEffect(() => {
    if (workState.ok) setPlanOpen(false); // eslint-disable-line react-hooks/set-state-in-effect
  }, [workState]);

  return (
    <section aria-label="Participation" className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm">
          <Users className="size-4 text-muted" aria-hidden />
          <span>
            <strong className="font-semibold">{workingCount}</strong> {workingCount === 1 ? "person" : "people"} working
            <span className="text-muted"> · {interestedCount} interested</span>
          </span>
        </p>

        {viewer === "anonymous" && joinable && (
          <Link href={`/login?next=${encodeURIComponent(`/problems/${problemId}`)}`} className="text-sm font-medium underline underline-offset-2">
            Sign in to participate
          </Link>
        )}
        {viewer === "unverified" && joinable && (
          <Link href="/settings" className="text-sm text-muted underline underline-offset-2">Verify your email to participate</Link>
        )}
        {viewer === "creator" && <span className="text-[13px] text-muted">You created this problem.</span>}

        {viewer === "member" && joinable && !isWorking && (
          <div className="flex flex-wrap gap-2">
            {participation?.kind === "INTERESTED" ? (
              <form action={leave}>
                <input type="hidden" name="problemId" value={problemId} />
                <input type="hidden" name="mode" value="unfollow" />
                <Button type="submit" variant="secondary" size="sm" loading={leaving}>
                  <Eye aria-hidden /> Following · Unfollow
                </Button>
              </form>
            ) : (
              <form action={follow}>
                <input type="hidden" name="problemId" value={problemId} />
                <Button type="submit" variant="secondary" size="sm" loading={following}>
                  <Eye aria-hidden /> I’m interested
                </Button>
              </form>
            )}
            <Button size="sm" onClick={() => setPlanOpen((o) => !o)} aria-expanded={planOpen}>
              <Hammer aria-hidden /> Start working
            </Button>
          </div>
        )}
        {viewer === "member" && isWorking && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setPlanOpen((o) => !o)} aria-expanded={planOpen}>
              Update plan
            </Button>
            <form action={leave}>
              <input type="hidden" name="problemId" value={problemId} />
              <input type="hidden" name="mode" value="stop" />
              <Button type="submit" variant="ghost" size="sm" loading={leaving}>Stop working</Button>
            </form>
          </div>
        )}
      </div>

      {[followState, leaveState].map((s, i) => (s.message ? <FormMessage key={i} state={s} /> : null))}

      {isWorking && (
        <div className="flex flex-col gap-2 rounded-md bg-surface px-3 py-2.5 text-[13px]">
          <p>
            <strong className="font-medium">You’re working on this.</strong>{" "}
            {participation.etaAt ? <>Your estimate: {fmt.format(participation.etaAt)}.</> : "No delivery estimate set."}{" "}
            Submitting solutions arrives in the next phase of the build.
          </p>
          {participation.requirementsChangedSinceStart && (
            <p className="text-warning">The requirements changed since you started — check the latest revision and clarifications.</p>
          )}
          {participation.inactive && (
            <form action={stillActive} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="problemId" value={problemId} />
              <span className="text-muted">
                No activity for {INACTIVE_AFTER_DAYS}+ days, so you’re not counted as working.
              </span>
              <Button type="submit" size="sm" variant="secondary" loading={touching}>I’m still working</Button>
            </form>
          )}
          {activeState.message && <FormMessage state={activeState} />}
        </div>
      )}

      {planOpen && viewer === "member" && joinable && (
        <form action={work} className="flex flex-col gap-4 border-t border-border pt-4" key={workState.ok ? "saved" : "form"}>
          <FormMessage state={workState.ok ? {} : workState} />
          <p className="text-[13px] text-muted">
            Working is not exclusive — others may work on it too. Both fields are optional.
          </p>
          <input type="hidden" name="problemId" value={problemId} />
          <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
            <Field label="Estimated delivery" htmlFor="eta" error={workState.fieldErrors?.eta}>
              <Input id="eta" name="eta" type="date" defaultValue={dateInput(participation?.etaAt ?? null)} min={new Date().toISOString().slice(0, 10)} />
            </Field>
            <Field label="Planned approach" htmlFor="planNote" error={workState.fieldErrors?.planNote} hint="Only the problem creator sees this.">
              <Textarea id="planNote" name="planNote" rows={2} maxLength={LIMITS.planNote.max} defaultValue={participation?.planNote ?? ""} />
            </Field>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={working}>
              {isWorking ? "Save plan" : "Start working"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setPlanOpen(false)}>Cancel</Button>
          </div>
        </form>
      )}
    </section>
  );
}
