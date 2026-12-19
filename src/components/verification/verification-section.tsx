import Link from "next/link";
import { formatDate } from "@/components/problems/problem-overview";
import { ReportButton } from "@/components/moderation/report-button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import type { SolutionDetail } from "@/modules/solutions/service";
import { LEVELS, allowedKinds, verificationLevel } from "@/modules/verification/rules";
import { RUNNER_USERNAME } from "@/modules/runner/constants";
import { VerificationForm } from "./verification";

type Props = {
  solutionId: string;
  version: SolutionDetail["versions"][number];
  viewer: { id: string; emailVerified: boolean; isSolver: boolean; isCreator: boolean; isStaff: boolean } | null;
  /** Whether new checks can still be recorded (not removed or withdrawn). */
  open: boolean;
};

/** The verification level of one submitted version, and who checked what. */
export function VerificationSection({ solutionId, version, viewer, open }: Props) {
  if (!version.submittedAt) return null;
  const level = verificationLevel({
    hasEvidence: version.artifacts.some((a) => a.isEvidence),
    creatorReviewed: version.assessments.some((a) => a.by === "CREATOR") || version.reviews.length > 0,
    records: version.verifications,
  });
  const failed = version.verifications.filter((r) => !r.passed).length;
  const kinds = viewer?.emailVerified && open ? allowedKinds(viewer) : [];

  return (
    <section aria-labelledby="verification" className="flex flex-col gap-3 border-t border-border pt-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="verification" className="text-base font-semibold">Verification</h2>
        <Badge tone={level >= 3 ? "accent" : "outline"}>Level {level}: {LEVELS[level].name}</Badge>
      </div>
      <p className="text-sm text-muted">{LEVELS[level].meaning}</p>
      {failed > 0 && <p className="text-sm text-warning">{failed === 1 ? "One check" : `${failed} checks`} reported that it did not work. Read below.</p>}
      {version.verifications.length > 0 && (
        <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
          {version.verifications.map((r) => (
            <li key={r.id} className="flex flex-col gap-1 px-3 py-2.5">
              <p className="text-[13px] text-muted">
                <span className={cn("font-medium", r.passed ? "text-success" : "text-danger")}>{r.passed ? "Worked" : "Did not work"}</span>
                {" · "}
                {r.kind === "CONTROLLED_TEST" ? "Commit test" : "Reproduction"} by{" "}
                <Link href={`/u/${r.verifier.username}`} className="font-medium text-foreground hover:underline">
                  {r.verifier.profile?.displayName ?? r.verifier.username}
                </Link>{" "}
                · {formatDate(r.createdAt)}
                {r.commitSha && <> · <code className="font-mono">{r.commitSha.slice(0, 10)}</code></>}
              </p>
              <p className="text-sm whitespace-pre-wrap">{r.method}</p>
              {r.environment && <p className="text-xs text-muted">{r.environment}</p>}
              {viewer && viewer.id !== r.verifierId && r.verifier.username !== RUNNER_USERNAME && (
                <ReportButton targetType="VERIFICATION" targetId={r.id} />
              )}
            </li>
          ))}
        </ul>
      )}
      {kinds.length > 0 && (
        <VerificationForm
          solutionId={solutionId}
          versionId={version.id}
          kinds={kinds}
          commitSha={version.artifacts.find((a) => a.commitSha)?.commitSha ?? undefined}
        />
      )}
    </section>
  );
}
