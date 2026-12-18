import type { ReactNode } from "react";
import { PublicHero } from "@/components/night/public-hero";

/** Layout for legal pages while the final text is being prepared (Blueprint C12). */
export function LegalDraft({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <PublicHero eyebrow="Legal" title={title}>
        Plain-language terms for the early build.
      </PublicHero>
      <div className="mx-auto grid max-w-content gap-10 px-6 py-16 sm:px-10 md:grid-cols-[14rem_1fr]">
        <aside className="flex flex-col gap-2 self-start border border-warning-border bg-warning-surface p-4 md:sticky md:top-28">
          <p className="font-mono text-[11px] tracking-[0.08em] text-warning uppercase">[Draft]</p>
          <p className="text-[13px] leading-relaxed text-foreground/80">
            A working summary. The final, lawyer-reviewed text replaces it before public launch, and changes never apply
            retroactively to existing content.
          </p>
        </aside>
        <article className="flex max-w-prose flex-col gap-4 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:border-t [&_h2]:border-border [&_h2]:pt-6 [&_h2]:text-2xl [&_h2]:font-medium [&_h2]:tracking-[-0.03em] [&_h2:first-child]:mt-0 [&_li]:text-muted [&_p]:text-muted [&_strong]:text-foreground [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5">
          {children}
        </article>
      </div>
    </>
  );
}
