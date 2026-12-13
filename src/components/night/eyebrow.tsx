"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#/<>";

/**
 * A section label in the night style: a green dot and a bracketed mono label, e.g. • [HOW IT WORKS].
 * When it first scrolls into view its letters decode from random glyphs (about half a second).
 * The real label is always what assistive technology reads.
 */
export function Eyebrow({ children, className, align = "left" }: { children: string; className?: string; align?: "left" | "right" | "center" }) {
  const label = children.toUpperCase();
  const [shown, setShown] = useState(label);
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 650);
        const settled = Math.floor(p * label.length);
        setShown(
          label
            .split("")
            .map((c, i) => (i < settled || c === " " ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
            .join(""),
        );
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [label]);

  return (
    <p
      ref={ref}
      className={cn(
        "flex items-center gap-2.5 font-mono text-[13px] tracking-[0.08em] text-foreground",
        align === "right" && "flex-row-reverse",
        align === "center" && "justify-center",
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--color-accent)]" />
      <span aria-label={label}>
        <span aria-hidden>[{shown}]</span>
      </span>
    </p>
  );
}
