import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/states";
import { platformCounts, platformMetrics } from "@/modules/admin/queries";
import { requireStaff } from "@/modules/admin/guard";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/** Admin dashboard: what needs attention, and platform health (Blueprint C15). */
export default function AdminPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Admin" title="Administration" description="Moderation queues and platform health. Every action you take here is recorded." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

const fmtDays = (v: number | null) => (v === null ? "—" : v < 1 ? `${Math.round(v * 24)} h` : `${v.toFixed(1)} d`);
const fmtPct = (v: number | null) => (v === null ? "—" : `${Math.round(v)}%`);

async function Dashboard() {
  await requireStaff("/admin");
  const [counts, m] = await Promise.all([platformCounts(), platformMetrics()]);
  const needs = [
    { label: "Open reports", value: counts.openReports, href: "/admin/reports" },
    { label: "First problems to review", value: counts.pendingProblems, href: "/moderation" },
    { label: "Technology suggestions", value: counts.pendingTech, href: "/admin/taxonomy" },
  ];
  const metrics = [
    { label: "Time to first participant", value: fmtDays(m.timeToParticipant), why: "Is discovery working?" },
    { label: "Time to first solution", value: fmtDays(m.timeToSolution), why: "Are solvers motivated?" },
    { label: "Problems with a solution within 14 days", value: fmtPct(m.solvedIn14), why: "Supply health" },
    { label: "Acceptance rate (accept ÷ accept + reject)", value: fmtPct(m.acceptance), why: "Solution quality and creator engagement" },
    { label: "Median time to first review", value: fmtDays(m.timeToReview), why: "Creator responsiveness" },
    { label: "Resolved within 30 days (North Star)", value: fmtPct(m.resolvedIn30), why: "Overall product success" },
    { label: "Weekly active solvers", value: m.weeklySolvers === null ? "—" : String(m.weeklySolvers), why: "Community health" },
    { label: "Appeals per 100 reviews", value: m.appealsPer100 === null ? "—" : m.appealsPer100.toFixed(1), why: "Fairness signal" },
  ];
  return (
    <>
      <section className="grid gap-3 sm:grid-cols-3" aria-label="Needs attention">
        {needs.map((n) => (
          <Link key={n.label} href={n.href} className={`rounded-lg border p-4 hover:border-border-strong ${n.value ? "border-foreground" : "border-border"}`}>
            <p className="text-2xl font-semibold tabular-nums">{n.value}</p>
            <p className="text-[13px] text-muted">{n.label}</p>
          </Link>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Platform health (C15)</SectionTitle>
        <dl className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((x) => (
            <div key={x.label} className="flex flex-col gap-1 bg-panel p-4">
              <dt className="text-[13px] text-muted">{x.label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{x.value}</dd>
              <dd className="text-xs text-subtle">{x.why}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Totals</SectionTitle>
        <p className="text-sm text-muted">
          {counts.users} active users ({counts.suspended} suspended) · {counts.solutions} submitted solutions · problems:{" "}
          {Object.entries(counts.problems).map(([s, n]) => `${s.toLowerCase().replace("_", " ")} ${n}`).join(", ") || "none"}
        </p>
      </section>
    </>
  );
}
