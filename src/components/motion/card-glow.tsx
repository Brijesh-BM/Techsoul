"use client";

import { useEffect, useRef } from "react";

/**
 * Lightweight cursor-following radial glow layer for editorial cards.
 * Attaches pointer tracking to its parent element via CSS variables (--mx, --my)
 * with zero React re-renders and zero idle CPU usage.
 */
export function CardGlowLayer() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const onMove = (e: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      parent.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      parent.style.setProperty("--my", `${e.clientY - rect.top}px`);
    };
    parent.addEventListener("pointermove", onMove, { passive: true });
    return () => parent.removeEventListener("pointermove", onMove);
  }, []);

  return <div ref={ref} aria-hidden className="card-glow-layer" />;
}
