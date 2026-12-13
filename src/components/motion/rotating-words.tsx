"use client";

import { useEffect, useState } from "react";

/** Cycles through words with a 3D flip-in. The full list is available to screen readers. */
export function RotatingWords({ words, interval = 2200 }: { words: string[]; interval?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % words.length), interval);
    return () => clearInterval(t);
  }, [words.length, interval]);
  return (
    <span className="relative inline-block [perspective:600px]">
      <span className="sr-only">{words.join(", ")}</span>
      <span key={i} aria-hidden className="text-gradient inline-block animate-word">
        {words[i]}
      </span>
    </span>
  );
}
