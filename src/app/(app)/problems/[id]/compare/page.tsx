import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/states";
import { SolutionStatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import { db } from "@/lib/db";
import { requireUser } from "@/modules/auth/dal";
import { AI_DISCLOSURE, FAMILY_LABELS, RESULT_LABELS } from "@/modules/solutions/rules";

export const metadata: Metadata = { title: "Compare solutions", robots: { index: false } };

/** Compare view (Blueprint D.6): 2–3 solutions side by side, criteria matrix, artifacts and evidence. Creator only. */
export default function ComparePage({ params, searchParams }: PageProps<"/problems/[id]/compare">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Compare params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const tone = { MET: "text-success", PARTIAL: "text-warning", NOT_MET: "text-danger" } as const;

async function Compare({ params, searchParams }: PageProps<"/problems/[id]/compare">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/problems/${id}/compare`);
  const problem = await db.problem.findFirst({ where: { id, creatorId: user.id }, select: { id: true, title: true, criteria: { orderBy: { order: "asc" }, select: { text: true } } } });
  if (!problem) notFound();

  const all = await db.solution.findMany({
    where: { problemId: id, firstSubmittedAt: { not: null } },
    orderBy: { firstSubmittedAt: "asc" },
    select: {
      id: true,
      status: true,
      solver: { select: { username: true, profile: { select: { displayName: true } } } },
      versions: {
        where: { submittedAt: { not: null } },
        orderBy: { number: "desc" },
        take: 1,
        select: { number: true, title: true, aiDisclosure: true, license: { select: { name: true } }, artifacts: { select: { id: true, label: true, family: true, isEvidence: true } }, assessments: true },
      },
    },
  });
  const requested = (Array.isArray(query.ids) ? query.ids : query.ids ? [query.ids] : []).filter((x) => all.some((s) => s.id === x));
  const chosen = (requested.length ? all.filter((s) => requested.includes(s.id)) : all).slice(0, 3);

  return (
    <>
      <ButtonLink href={`/problems/${id}?tab=solutions`} variant="ghost" size="sm" className="-ml-3 self-start"><ArrowLeft aria-hidden /> {problem.title}</ButtonLink>
      <PageHeader title="Compare solutions" description="Judge each solution against your criteria — never against each other." />
      <form method="get" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md bg-surface px-4 py-3 text-sm">
        {all.map((s) => (
          <label key={s.id} className="flex items-center gap-2">
            <Checkbox name="ids" value={s.id} defaultChecked={chosen.some((c) => c.id === s.id)} />
            {s.versions[0]?.title} <span className="text-muted">({s.solver.profile?.displayName ?? s.solver.username})</span>
          </label>
        ))}
        <Button type="submit" size="sm" variant="secondary">Compare (up to 3)</Button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
          <thead>
            <tr>
              <th className="w-56 border-b border-border p-3 align-bottom text-[13px] font-medium text-muted">Criterion</th>
              {chosen.map((s) => (
                <th key={s.id} className="border-b border-border p-3 align-bottom">
                  <Link href={`/solutions/${s.id}`} className="font-semibold hover:underline">{s.versions[0]?.title}</Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-normal text-muted">
                    <SolutionStatusBadge status={s.status} /> v{s.versions[0]?.number} · {s.solver.profile?.displayName ?? s.solver.username}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {problem.criteria.map((c, i) => (
              <tr key={i}>
                <th scope="row" className="border-b border-border p-3 align-top text-[13px] font-normal">{i + 1}. {c.text}</th>
                {chosen.map((s) => {
                  const self = s.versions[0]?.assessments.find((a) => a.by === "SOLVER" && a.criterionIndex === i);
                  const mine = s.versions[0]?.assessments.find((a) => a.by === "CREATOR" && a.criterionIndex === i);
                  return (
                    <td key={s.id} className="border-b border-border p-3 align-top text-[13px]">
                      <div>Self-check: <span className={cn("font-medium", self && tone[self.result])}>{self ? RESULT_LABELS[self.result] : "—"}</span></div>
                      {self?.note && <div className="text-muted">“{self.note}”</div>}
                      <div className="mt-1">Your score: <span className={cn("font-medium", mine && tone[mine.result])}>{mine ? RESULT_LABELS[mine.result] : "not scored"}</span></div>
                    </td>
                  );
                })}
              </tr>
            ))}
            {[
              ["Artifacts", (s: (typeof chosen)[number]) => s.versions[0]?.artifacts.filter((a) => !a.isEvidence).map((a) => `${a.label} (${FAMILY_LABELS[a.family]})`).join(", ") || "—"],
              ["Evidence", (s: (typeof chosen)[number]) => s.versions[0]?.artifacts.filter((a) => a.isEvidence).map((a) => a.label).join(", ") || "—"],
              ["AI use", (s: (typeof chosen)[number]) => (s.versions[0]?.aiDisclosure ? AI_DISCLOSURE[s.versions[0].aiDisclosure].label : "—")],
              ["License on acceptance", (s: (typeof chosen)[number]) => s.versions[0]?.license?.name ?? "—"],
            ].map(([label, get]) => (
              <tr key={label as string}>
                <th scope="row" className="border-b border-border p-3 align-top text-[13px] font-medium text-muted">{label as string}</th>
                {chosen.map((s) => <td key={s.id} className="border-b border-border p-3 align-top text-[13px]">{(get as (x: typeof s) => string)(s)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
