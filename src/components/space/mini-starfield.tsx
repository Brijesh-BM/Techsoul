"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

/** A lightweight twinkling starfield for decorative panels: ~30 fps, paused offscreen and in hidden tabs. */
export function MiniStarfield({ className, density = 0.00018 }: { className?: string; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    let stars: { x: number; y: number; z: number; ph: number }[] = [];
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      stars = Array.from({ length: Math.round(w * h * density) + 40 }, () => ({ x: Math.random() * w, y: Math.random() * h, z: 0.2 + Math.random() * 0.8, ph: Math.random() * 6.28 }));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    let raf = 0;
    let visible = true;
    let last = 0;
    const start = () => {
      cancelAnimationFrame(raf);
      if (visible && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(canvas);
    document.addEventListener("visibilitychange", start);
    function draw(now: number) {
      // A slow twinkle needs no more than ~30 fps; skipping frames halves the cost.
      if (!reduced && now - last < 32) {
        raf = requestAnimationFrame(draw);
        return;
      }
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const t = now / 1000;
      for (const s of stars) {
        const a = reduced ? 0.7 : 0.45 + 0.55 * Math.sin(t * (0.6 + s.z * 1.8) + s.ph);
        ctx.fillStyle = `rgba(225,236,255,${a * s.z})`;
        const x = reduced ? s.x : (s.x + t * 4 * s.z) % w;
        ctx.fillRect(x, s.y, s.z * 1.7, s.z * 1.7);
      }
      if (visible && !document.hidden && !reduced) raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", start);
    };
  }, [density]);
  return <canvas ref={ref} aria-hidden className={cn("pointer-events-none absolute inset-0 size-full", className)} />;
}
