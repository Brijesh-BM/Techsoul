import type { ReactNode } from "react";
import { Eyebrow } from "@/components/night/eyebrow";
import { cn } from "@/lib/cn";

/**
 * Page title block (v1 §21.4 hierarchy: page title → section title → card title), in the night
 * style: an optional bracket label, a large tight title, and a hairline rule beneath.
 */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex animate-fade-up flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="flex flex-col gap-3">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className="text-[2rem] leading-[1.02] font-medium tracking-[-0.045em] text-foreground sm:text-[2.6rem]">{title}</h1>
        {description && <p className="max-w-2xl text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/**
 * Section title as a bracket label: • [SECTION]. The dot and brackets are decorative,
 * so the heading's accessible name is just the words.
 */
export function SectionTitle({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <h2 className={cn("flex items-center gap-2.5 font-mono text-[12.5px] font-normal tracking-[0.08em] text-foreground uppercase", className)}>
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-accent shadow-[0_0_10px_var(--color-accent)]" />
      <span>
        <span aria-hidden>[</span>
        {children}
        <span aria-hidden>]</span>
      </span>
    </h2>
  );
}

/** A full-width section in the night style: a rule, the bracket title and an optional mono action. */
export function NightSection({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-5 border-t border-border pt-5", className)}>
      <div className="flex items-center justify-between gap-4">
        <SectionTitle>{title}</SectionTitle>
        {action && <div className="font-mono text-[12px] tracking-[0.08em] text-muted uppercase [&_a]:transition-colors [&_a:hover]:text-foreground">{action}</div>}
      </div>
      {children}
    </section>
  );
}
