import { Award, BadgeCheck, Gauge, Medal } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/components/problems/problem-overview";
import { Badge } from "@/components/ui/badge";
import { SectionTitle } from "@/components/ui/page-header";
import type { ReputationProfile } from "@/modules/reputation/queries";

/** Reputation, tier, badges, reliability (Blueprint E.7) and the accepted-solutions portfolio (D.13). */
export function ReputationSection({ rep, isOwner }: { rep: ReputationProfile; isOwner: boolean }) {
  return (
    <>
      <section aria-labelledby="standing" className="flex flex-col gap-4">
        <SectionTitle><span id="standing">Reputation</span></SectionTitle>
        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
          <div className="flex flex-col gap-1 bg-white p-4">
            <span className="flex items-center gap-1.5 text-[13px] text-muted"><Medal className="size-3.5" aria-hidden /> Tier</span>
            <span className="text-xl font-semibold">{rep.tier}</span>
            {rep.next && (
              <span className="text-xs text-muted">
                Next: {rep.next.name} —{" "}
                {[
                  rep.next.pointsNeeded && `${rep.next.pointsNeeded} more points`,
                  rep.next.acceptedNeeded && `${rep.next.acceptedNeeded} more accepted`,
                  rep.next.domainsNeeded && `${rep.next.domainsNeeded} more domain`,
                ].filter(Boolean).join(", ")}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-1 bg-white p-4">
            <span className="flex items-center gap-1.5 text-[13px] text-muted"><Award className="size-3.5" aria-hidden /> Reputation</span>
            <span className="text-xl font-semibold tabular-nums">{rep.points}</span>
            <span className="text-xs text-muted">From accepted solutions, mentions, clarifications.</span>
          </div>
          <div className="flex flex-col gap-1 bg-white p-4">
            <span className="flex items-center gap-1.5 text-[13px] text-muted"><Gauge className="size-3.5" aria-hidden /> Reliability</span>
            <span className="text-xl font-semibold tabular-nums">{rep.reliability === null ? "—" : `${rep.reliability}%`}</span>
            <span className="text-xs text-muted">
              {rep.reliability === null ? "Shown after 3 attempts." : `Submitted on ${rep.reliability}% of the last ${Math.min(rep.attempts, 15)} attempts.`}
            </span>
          </div>
        </div>
        {rep.badges.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Badges">
            {rep.badges.map((b) => (
              <li key={b.id}>
                <Badge tone="accent" title={b.description}><BadgeCheck className="size-3" aria-hidden /> {b.name}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="portfolio" className="flex flex-col gap-4">
        <SectionTitle><span id="portfolio">Portfolio — accepted solutions</span></SectionTitle>
        {rep.portfolio.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-5 py-6 text-center text-sm text-muted">
            {isOwner ? "Accepted solutions appear here as proof of your skills." : "No accepted solutions yet."}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {rep.portfolio.map((p) => (
              <li key={p.id} className="flex flex-col gap-1 rounded-lg border border-border p-4">
                <p className="text-sm font-semibold">
                  {p.isPublished ? <Link href={`/solutions/${p.id}`} className="hover:underline">{p.title}</Link> : p.title}
                </p>
                <p className="text-[13px] text-muted">{p.summary}</p>
                <p className="text-xs text-muted">
                  Accepted for <Link href={`/problems/${p.problem.id}`} className="font-medium text-foreground hover:underline">{p.problem.title}</Link> · {p.problem.domain.name}
                  {p.acceptedAt && ` · ${formatDate(p.acceptedAt)}`}
                  {!p.isPublished && " · solution kept private"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
