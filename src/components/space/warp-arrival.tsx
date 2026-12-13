"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Arrival from Space: hyperspace streaks decelerate and fade out over the problem page.
 * Plays only right after a jump from Space (a one-time sessionStorage marker), never otherwise.
 */
export function WarpArrival({ problemId }: { problemId: string }) {
  const [active, setActive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let marker: string | null = null;
    try {
      marker = sessionStorage.getItem("ts:warp");
      sessionStorage.removeItem("ts:warp");
    } catch {}
    if (marker === problemId && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setActive(true); // eslint-disable-line react-hooks/set-state-in-effect
  }, [problemId]);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);
    const streaks = Array.from({ length: 260 }, () => ({ a: Math.random() * Math.PI * 2, d: Math.random() * Math.max(w, h) * 0.6, z: 0.3 + Math.random() * 0.7 }));
    const start = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const p = Math.min(1, (now - start) / 1100);
      const speed = Math.pow(1 - p, 2);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = `rgba(5,7,11,${0.92 * (1 - p)})`;
      ctx.fillRect(0, 0, w, h);
      for (const s of streaks) {
        const x = w / 2 + Math.cos(s.a) * s.d;
        const y = h / 2 + Math.sin(s.a) * s.d;
        const len = 140 * speed * s.z;
        ctx.strokeStyle = `rgba(210,232,255,${(1 - p) * s.z})`;
        ctx.lineWidth = s.z * 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(s.a) * len, y + Math.sin(s.a) * len);
        ctx.stroke();
        s.d += 18 * speed * s.z;
      }
      if (p < 1) raf = requestAnimationFrame(draw);
      else setActive(false);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  if (!active) return null;
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-50" />;
}
