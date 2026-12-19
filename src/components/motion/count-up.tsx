"use client";

import { useEffect, useRef } from "react";

/**
 * Smooth easeOutExpo roll-up counter for KPI tiles.
 * Renders the exact server value immediately for SSR/no-CLS, then animates cleanly on mount
 * when value > 0 and reduced motion is not requested.
 */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const duration = 620;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(2, -10 * t);
      el.textContent = Math.round(eased * value).toLocaleString("en");
      if (t < 1) raf = requestAnimationFrame(tick);
      else el.textContent = value.toLocaleString("en");
    };

    el.textContent = "0";
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span ref={ref} className={className}>
      {value.toLocaleString("en")}
    </span>
  );
}
