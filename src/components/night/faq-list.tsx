import { Plus } from "lucide-react";
import type { FaqItem } from "@/content/faq";

/**
 * Questions as numbered, expandable rows. Native <details>, so it works without JavaScript,
 * with the keyboard and with screen readers; the plus turns into a cross when open.
 */
export function FaqList({ items, start = 1 }: { items: FaqItem[]; start?: number }) {
  return (
    <ul className="border-b border-border">
      {items.map((item, i) => (
        <li key={item.q} className="border-t border-border">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-start gap-6 py-6 [&::-webkit-details-marker]:hidden">
              <span className="w-10 shrink-0 pt-1.5 font-mono text-[12px] text-subtle transition-colors group-open:text-accent">
                [{String(start + i).padStart(2, "0")}]
              </span>
              <span className="flex-1 text-xl leading-snug font-medium tracking-[-0.02em] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1 sm:text-2xl">
                {item.q}
              </span>
              <Plus aria-hidden className="mt-1.5 size-5 shrink-0 text-muted transition-transform duration-500 ease-[var(--ease-out-expo)] group-open:rotate-45 group-open:text-foreground" />
            </summary>
            <div className="flex max-w-3xl flex-col gap-3 pb-8 pl-16 text-[15px] leading-relaxed text-muted">
              {item.a.map((p) => (
                <p key={p.slice(0, 40)}>{p}</p>
              ))}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
