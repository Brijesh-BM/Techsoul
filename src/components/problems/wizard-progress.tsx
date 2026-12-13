import Link from "next/link";
import { cn } from "@/lib/cn";
import { WIZARD_STEPS } from "@/modules/problems/constants";

/** Progress bar of Post a Problem (Blueprint D.2). Steps link back once a draft exists. */
export function WizardProgress({ current, problemId }: { current: number; problemId?: string }) {
  return (
    <nav aria-label="Post a Problem steps">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2">
        {WIZARD_STEPS.map((s, i) => {
          const state = s.n === current ? "current" : s.n < current ? "done" : "todo";
          const content = (
            <>
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border text-[11px] font-medium tabular-nums",
                  state === "current" && "border-foreground bg-foreground text-background",
                  state === "done" && "border-foreground text-foreground",
                  state === "todo" && "border-border-strong text-muted",
                )}
              >
                {s.n}
              </span>
              <span className={cn("text-[13px]", state === "current" ? "font-medium text-foreground" : "text-muted")}>{s.title}</span>
            </>
          );
          return (
            <li key={s.n} className="flex items-center gap-2">
              {problemId && state !== "current" ? (
                <Link href={`/problems/${problemId}/edit?step=${s.n}`} className="flex items-center gap-2 rounded-sm hover:underline">
                  {content}
                </Link>
              ) : (
                <span className="flex items-center gap-2" aria-current={state === "current" ? "step" : undefined}>
                  {content}
                </span>
              )}
              {i < WIZARD_STEPS.length - 1 && <span aria-hidden className="hidden h-px w-6 bg-border sm:block" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
