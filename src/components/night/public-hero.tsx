import type { ReactNode } from "react";
import { Eyebrow } from "@/components/night/eyebrow";
import { SplitHeading } from "@/components/night/split-heading";

/** The opening block of a public page: bracket label, display title, intro, and a rule beneath. */
export function PublicHero({ eyebrow, title, children, actions }: { eyebrow: string; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-content flex-col gap-8 px-6 pt-20 pb-14 sm:px-10 md:pt-28">
        <Eyebrow>{eyebrow}</Eyebrow>
        <SplitHeading as="h1" text={title} step={55} className="max-w-4xl text-5xl leading-[0.98] font-medium tracking-[-0.05em] sm:text-7xl" />
        {(children || actions) && (
          <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
            {children && <div className="max-w-2xl text-lg leading-snug text-muted">{children}</div>}
            {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
          </div>
        )}
      </div>
    </header>
  );
}

/** A public page section: bracket label in a narrow left column, content on the right. */
export function PublicSection({ eyebrow, title, children, id }: { eyebrow: string; title?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} aria-label={title ?? eyebrow} className="scroll-mt-24 border-b border-border">
      <div className="mx-auto grid max-w-content gap-10 px-6 py-20 sm:px-10 md:grid-cols-[14rem_1fr]">
        <Eyebrow>{eyebrow}</Eyebrow>
        <div className="flex min-w-0 flex-col gap-10">
          {title && <SplitHeading text={title} className="max-w-3xl text-4xl leading-none font-medium tracking-[-0.045em] sm:text-5xl" />}
          {children}
        </div>
      </div>
    </section>
  );
}
