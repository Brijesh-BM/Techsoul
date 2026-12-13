import type { CSSProperties, ElementType } from "react";
import { InView } from "@/components/motion/in-view";
import { cn } from "@/lib/cn";

/**
 * A display heading whose words rise into place one after another when it scrolls into view.
 * The full sentence stays in the DOM as text, so it reads normally to screen readers and search.
 */
export function SplitHeading({
  text,
  as = "h2",
  className,
  delay = 0,
  step = 45,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
  step?: number;
}) {
  const words = text.split(" ");
  return (
    <InView as={as} className={cn("text-balance", className)}>
      {words.map((w, i) => (
        <span key={i}>
          <span className="split-word">
            <span style={{ "--d": `${delay + i * step}ms` } as CSSProperties}>{w}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </InView>
  );
}
