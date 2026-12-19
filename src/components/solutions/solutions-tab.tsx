import { Award, Lock, Paperclip, Send } from "lucide-react";
import Link from "next/link";
import { age } from "@/components/discovery/problem-card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { SolutionStatusBadge } from "@/components/ui/status-badge";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import { getChallengeSpec } from "@/modules/runner/rules";
import { startSolutionAction } from "@/modules/solutions/actions";
import type { ProblemSolutionCard } from "@/modules/solutions/queries";
import { QuickChallengeSubmit } from "./quick-challenge-submit";

/** Solutions tab (v1 §8.4, Blueprint D.5–D.6, E.6). */
export function SolutionsTab({
  problemId,
  solutions,
  viewer,
  isCreator,
  accepting,
  deadlinePassed,
  compareSlot,
}: {
  problemId: string;
  solutions: ProblemSolutionCard[];
  viewer: { id: string; verified: boolean } | null;
  isCreator: boolean;
  accepting: boolean;
  deadlinePassed: boolean;
  /** Creator-only extras (compare link), added by the review phase. */
  compareSlot?: React.ReactNode;
}) {
  const now = new Date();
  const challengeSpec = getChallengeSpec(problemId);
  const mine = viewer ? solutions.find((s) => s.solverId === viewer.id) : undefined;
  const others = solutions.filter((s) => s !== mine && s.latest);

  return (
    <div className="flex flex-col gap-6 pt-6">
      {!isCreator && !mine && accepting && !deadlinePassed && viewer?.verified && challengeSpec ? (
        <QuickChallengeSubmit
          problemId={problemId}
          entryFile={challengeSpec.entryFile}
          testFile={challengeSpec.testFile}
          runtime={challengeSpec.runtime}
        />
      ) : !isCreator && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface px-4 py-3 text-sm">
          {mine ? (
            <>
              <span>
                You have a solution here{mine.status === "DRAFT" ? " (draft)" : ""}. <SolutionStatusBadge status={mine.status} />
              </span>
              <ButtonLink href={mine.status === "DRAFT" ? `/solutions/${mine.id}/edit` : `/solutions/${mine.id}`} size="sm">
                {mine.status === "DRAFT" ? "Continue draft" : "Open your solution"}
              </ButtonLink>
            </>
          ) : !accepting || deadlinePassed ? (
            <span className="text-muted">This problem no longer accepts solutions.</span>
          ) : !viewer ? (
            <span>
              <Link href={`/login?next=${encodeURIComponent(`/problems/${problemId}?tab=solutions`)}`} className="font-medium underline underline-offset-2">Sign in</Link> to submit a solution.
            </span>
          ) : !viewer.verified ? (
            <span><Link href="/settings" className="font-medium underline underline-offset-2">Verify your email</Link> to submit a solution.</span>
          ) : (
            <>
              <span>Solved it? Package your explanation, artifacts and evidence as a solution.</span>
              <form action={startSolutionAction}>
                <input type="hidden" name="problemId" value={problemId} />
                <Button type="submit" size="sm"><Send aria-hidden /> Submit a solution</Button>
              </form>
            </>
          )}
        </div>
      )}

      {compareSlot}

      {others.length === 0 && !(mine && mine.latest) ? (
        <p className="py-8 text-center text-sm text-muted">No solutions submitted yet.</p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Solutions">
          {[...(mine?.latest ? [mine] : []), ...others].map((s) => {
            const name = s.solver.profile?.displayName ?? s.solver.username;
            const canOpen = isCreator || s.solverId === viewer?.id || s.isPublished;
            const met = s.latest?.assessments.filter((a) => a.result === "MET").length ?? 0;
            const total = s.latest?.assessments.length ?? 0;
            return (
              <li key={s.id} className="flex flex-col gap-2 rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <SolutionStatusBadge status={s.status} />
                  {s.honorableMention && <Badge tone="accent"><Award className="size-3" aria-hidden /> Honorable mention</Badge>}
                  {s.isPublished && <Badge tone="outline">Published</Badge>}
                  <span className="inline-flex items-center gap-1"><Paperclip className="size-3.5" aria-hidden /> {s.latest?._count.artifacts ?? 0} artifacts</span>
                  {(s.submittedVersion ?? 1) > 1 && <span>· version {s.submittedVersion}</span>}
                </div>
                <h3 className="text-[15px] font-semibold">
                  {canOpen ? <Link href={`/solutions/${s.id}`} className="hover:underline">{s.latest?.title}</Link> : s.latest?.title}
                </h3>
                {canOpen && s.latest?.summary && <p className="line-clamp-2 text-sm text-muted">{s.latest.summary}</p>}
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <Avatar name={name} src={avatarUrl(s.solver.profile?.avatarKey)} size="sm" />
                  <Link href={`/u/${s.solver.username}`} className="font-medium text-foreground hover:underline">{name}</Link>
                  {s.firstSubmittedAt && <span>· submitted {age(s.firstSubmittedAt, now)}</span>}
                  {isCreator && total > 0 && <span>· self-check: {met}/{total} met</span>}
                  {!canOpen && (
                    <span className="inline-flex items-center gap-1"><Lock className="size-3" aria-hidden /> Sealed until the creator decides</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
