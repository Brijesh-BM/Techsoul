import { Award } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/components/problems/problem-overview";
import { Avatar } from "@/components/ui/avatar";
import { Alert } from "@/components/ui/states";
import { avatarUrl } from "@/modules/profiles/avatar-url";
import { CLOSE_REASONS } from "@/modules/reviews/rules";
import type { CloseReason } from "@/generated/prisma/enums";

type Accepted = {
  id: string;
  acceptedAt: Date | null;
  isPublished: boolean;
  solver: { username: string; profile: { displayName: string; avatarKey: string | null } | null };
  versions: { title: string; summary: string }[];
};

/** "Accepted solution" banner pinned at the top of a resolved problem (Blueprint D.8, C16). */
export function AcceptedSolutionBanner({ solution, canOpen }: { solution: Accepted; canOpen: boolean }) {
  const v = solution.versions[0];
  const name = solution.solver.profile?.displayName ?? solution.solver.username;
  return (
    <section aria-label="Accepted solution" className="flex flex-col gap-2 rounded-lg border border-accent-border bg-accent-surface p-4">
      <p className="flex items-center gap-2 text-[13px] font-medium text-success">
        <Award className="size-4" aria-hidden /> Accepted solution{solution.acceptedAt && ` · ${formatDate(solution.acceptedAt)}`}
      </p>
      <h2 className="text-base font-semibold">
        {canOpen ? <Link href={`/solutions/${solution.id}`} className="hover:underline">{v?.title}</Link> : v?.title}
      </h2>
      {v?.summary && <p className="text-sm text-foreground/80">{v.summary}</p>}
      <p className="flex items-center gap-2 text-[13px] text-muted">
        <Avatar name={name} src={avatarUrl(solution.solver.profile?.avatarKey)} size="sm" />
        by <Link href={`/u/${solution.solver.username}`} className="font-medium text-foreground hover:underline">{name}</Link>
        {!canOpen && <span>· full solution private unless the solver publishes it</span>}
      </p>
    </section>
  );
}

export function ClosedBanner({ reason, note, closedAt }: { reason: CloseReason | null; note: string | null; closedAt: Date | null }) {
  return (
    <Alert title={`Closed${closedAt ? ` on ${formatDate(closedAt)}` : ""}`}>
      {reason ? CLOSE_REASONS[reason] : "Closed by the creator"}
      {note && <> — {note}</>}
    </Alert>
  );
}
