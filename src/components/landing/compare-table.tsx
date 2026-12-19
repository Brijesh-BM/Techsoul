import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * "Why not just ask AI, a Q&A site, or hire someone?" — the question every audience asks first.
 * Categories, not competitors: the comparison is about the kind of help, not about any one company.
 */
const COLUMNS = ["Q&A sites", "AI chat", "Freelancing", "Techsoul"] as const;

const ROWS: { label: string; values: [boolean | "partial", boolean | "partial", boolean | "partial", boolean | "partial"] }[] = [
  { label: "Instant answer in seconds", values: [false, true, false, false] },
  { label: "Guaranteed payout for the solver", values: [false, false, true, false] },
  { label: "A written definition of “solved” before work starts", values: [false, false, "partial", true] },
  { label: "Works with your real data, hardware and systems", values: [false, false, true, true] },
  { label: "Several independent attempts at the same problem", values: [true, false, false, true] },
  { label: "Evidence attached to every claim", values: [false, false, "partial", true] },
  { label: "Automated test verification for practice challenges", values: [false, false, false, true] },
  { label: "Reviewed against criteria before it’s accepted", values: [false, false, "partial", true] },
  { label: "Rights settled up front, recorded on acceptance", values: [false, false, true, true] },
  { label: "Free to post", values: [true, "partial", false, true] },
];

function Cell({ v, highlight }: { v: boolean | "partial"; highlight: boolean }) {
  if (v === true)
    return (
      <span className={cn("inline-grid size-6 place-items-center rounded-full", highlight ? "bg-accent text-white" : "border border-border-strong text-foreground")}>
        <Check className="size-3.5" strokeWidth={2.5} aria-label="Yes" />
      </span>
    );
  if (v === "partial") return <span className="font-mono text-[11px] tracking-[0.08em] text-muted uppercase">Partly</span>;
  return <Minus className="size-4 text-subtle" aria-label="No" />;
}

export function CompareTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-left">
        <caption className="sr-only">How Techsoul compares with Q&A sites, AI chat and freelancing</caption>
        <thead>
          <tr className="border-b border-border-strong">
            <th scope="col" className="py-4 pr-6 font-mono text-[12px] font-normal tracking-[0.08em] text-muted uppercase">
              What you get
            </th>
            {COLUMNS.map((c) => (
              <th
                key={c}
                scope="col"
                className={cn(
                  "w-32 px-3 py-4 text-center font-mono text-[12px] font-normal tracking-[0.08em] uppercase",
                  c === "Techsoul" ? "bg-accent-surface text-accent" : "text-muted",
                )}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.label} className="group border-b border-border transition-colors hover:bg-surface">
              <th scope="row" className="py-4 pr-6 text-[15px] font-normal">
                {r.label}
              </th>
              {r.values.map((v, i) => (
                <td key={COLUMNS[i]} className={cn("px-3 py-4 text-center", i === 3 && "bg-accent-surface")}>
                  <span className="inline-flex justify-center">
                    <Cell v={v} highlight={i === 3} />
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
