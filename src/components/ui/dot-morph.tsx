"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export const DOT_MORPH_STATES = [
  "reading",
  "recalling",
  "weighing",
  "searching",
  "drafting",
  "listening",
  "planning",
  "dreaming",
  "converging",
] as const;

export type DotMorphState = (typeof DOT_MORPH_STATES)[number];

const STATE_LABELS: Record<DotMorphState, string> = {
  reading: "Reading…",
  recalling: "Recalling…",
  weighing: "Weighing…",
  searching: "Searching…",
  drafting: "Drafting…",
  listening: "Listening…",
  planning: "Planning…",
  dreaming: "Dreaming…",
  converging: "Converging…",
};

const CYCLE_PRESETS = {
  loading: ["searching", "planning", "converging"],
  idle: ["reading", "drafting", "listening", "weighing", "converging"],
  verify: ["reading", "weighing", "converging"],
} as const satisfies Record<string, readonly DotMorphState[]>;

export type DotMorphPreset = keyof typeof CYCLE_PRESETS;

const STAGE_POINT_COUNT = 360;
const MINI_POINT_COUNT = 120;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

type Vec3 = readonly [number, number, number];

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/**
 * Computes exact 3D target formations matching the 9 Mull states using the same point indices
 * so every point flows smoothly across transitions.
 */
function buildFormations(count: number): Record<DotMorphState, Vec3[]> {
  const rnd = seeded(90210);

  // 1. Reading: crisp horizontal latitude bands wrapping a sphere (even dot spacing per ring).
  const reading: Vec3[] = [];
  const latRings = 11;
  const ringWeights = Array.from({ length: latRings }, (_, r) => {
    const phi = ((r + 0.7) / (latRings + 0.4)) * Math.PI - Math.PI / 2;
    return Math.max(0.22, Math.cos(phi));
  });
  const weightSum = ringWeights.reduce((a, b) => a + b, 0);
  let placed = 0;
  for (let r = 0; r < latRings; r++) {
    const isLast = r === latRings - 1;
    const n = isLast ? count - placed : Math.max(6, Math.round((ringWeights[r] / weightSum) * count));
    const phi = ((r + 0.7) / (latRings + 0.4)) * Math.PI - Math.PI / 2;
    const rad = 0.9 * Math.cos(phi);
    const y = 0.9 * Math.sin(phi);
    for (let j = 0; j < n && placed < count; j++) {
      const theta = (j / n) * Math.PI * 2;
      reading.push([Math.cos(theta) * rad, y, Math.sin(theta) * rad]);
      placed++;
    }
  }
  while (reading.length < count) reading.push([0, 0.9, 0]);

  // 2. Recalling: stacked ascending helix ribbon coils.
  const recalling: Vec3[] = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const turns = 4.5;
    const angle = t * Math.PI * 2 * turns;
    const strand = (i % 3 - 1) * 0.08;
    const r = 0.56 + strand;
    return [Math.cos(angle) * r, (t - 0.5) * 1.48, Math.sin(angle) * r];
  });

  // 3. Weighing: balanced gyroscopic crossing orbital rings + center axis.
  const weighing: Vec3[] = Array.from({ length: count }, (_, i) => {
    const g = i % 4;
    const k = Math.floor(i / 4) / Math.ceil(count / 4);
    const theta = k * Math.PI * 2;
    const r = 0.9;
    if (g === 0) return [Math.cos(theta) * r, Math.sin(theta) * r, 0];
    if (g === 1) return [Math.cos(theta) * r * 0.92, Math.sin(theta) * 0.2, Math.sin(theta) * r * 0.92];
    if (g === 2) return [Math.cos(theta) * 0.2, Math.sin(theta) * r * 0.88, Math.sin(theta) * r * 0.88];
    return [0, (k - 0.5) * 1.5, 0];
  });

  // 4. Searching: dense even Fibonacci sphere.
  const searching: Vec3[] = Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = GOLDEN * i;
    return [Math.cos(theta) * r * 0.88, y * 0.88, Math.sin(theta) * r * 0.88];
  });

  // 5. Drafting: bold tilted 3D spiral torus vortex.
  const drafting: Vec3[] = Array.from({ length: count }, (_, i) => {
    const t = i / count;
    const v = t * Math.PI * 2 * 13;
    const u = t * Math.PI * 2;
    const major = 0.58;
    const minor = 0.28;
    const x = (major + minor * Math.cos(v)) * Math.cos(u);
    const y = (major + minor * Math.cos(v)) * Math.sin(u);
    const z = minor * Math.sin(v);
    // Tilt for dramatic 3D donut silhouette matching Mull frames 4-6.
    const ty = y * 0.84 - z * 0.54;
    const tz = y * 0.54 + z * 0.84;
    return [x * 1.05, ty * 1.05, tz * 1.05];
  });

  // 6. Listening: flat concentric acoustic ripple rings.
  const listening: Vec3[] = [];
  const lRings = 6;
  const lWeights = [1, 2, 3, 4, 5, 6];
  const lSum = lWeights.reduce((a, b) => a + b, 0);
  let lPlaced = 0;
  for (let r = 0; r < lRings; r++) {
    const isLast = r === lRings - 1;
    const n = isLast ? count - lPlaced : Math.max(8, Math.round((lWeights[r] / lSum) * count));
    const rad = 0.14 + (r / (lRings - 1)) * 0.82;
    for (let j = 0; j < n && lPlaced < count; j++) {
      const theta = (j / n) * Math.PI * 2;
      listening.push([Math.cos(theta) * rad, Math.sin(theta) * rad, 0]);
      lPlaced++;
    }
  }
  while (listening.length < count) listening.push([0, 0, 0]);

  // 7. Planning: rotating 3D wireframe cube lattice (clean architectural edges).
  const s = 0.68;
  const corners: Vec3[] = [
    [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
    [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
  ];
  const edges: readonly [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const planning: Vec3[] = Array.from({ length: count }, (_, i) => {
    const [aIdx, bIdx] = edges[i % edges.length];
    const perEdge = Math.max(1, Math.floor(count / edges.length));
    const t = Math.floor(i / edges.length) / perEdge;
    const a = corners[aIdx];
    const b = corners[bIdx];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  });

  // 8. Dreaming: loose floating spherical nebula cloud.
  const dreaming: Vec3[] = Array.from({ length: count }, () => {
    const u = rnd() * 2 - 1;
    const theta = rnd() * Math.PI * 2;
    const r = 0.25 + rnd() * 0.72;
    const rad = Math.sqrt(Math.max(0, 1 - u * u));
    return [Math.cos(theta) * rad * r, u * r, Math.sin(theta) * rad * r];
  });

  // 9. Converging: tight bright core + subtle outer halo dust.
  const converging: Vec3[] = Array.from({ length: count }, (_, i) => {
    const u = rnd() * 2 - 1;
    const theta = rnd() * Math.PI * 2;
    const isHalo = i % 6 === 0;
    const r = isHalo ? 0.42 + rnd() * 0.5 : Math.pow(rnd(), 1.9) * 0.34;
    const rad = Math.sqrt(Math.max(0, 1 - u * u));
    return [Math.cos(theta) * rad * r, u * r, Math.sin(theta) * rad * r];
  });

  return { reading, recalling, weighing, searching, drafting, listening, planning, dreaming, converging };
}

const STAGE_FORMATIONS = buildFormations(STAGE_POINT_COUNT);
const MINI_FORMATIONS = buildFormations(MINI_POINT_COUNT);

export type DotMorphProps = {
  state?: DotMorphState;
  cyclePreset?: DotMorphPreset;
  cycleMs?: number;
  size?: number;
  density?: "stage" | "mini";
  accent?: boolean;
  /** Force pure dark ink dots (e.g. on an inverted white pill). */
  ink?: "auto" | "light" | "dark";
  /** Enable cursor repulsion/parting waves on hover. */
  interactive?: boolean;
  /** Override system prefers-reduced-motion toggle. */
  reduceMotion?: boolean;
  className?: string;
  label?: string;
  onFps?: (fps: number) => void;
};

/**
 * Spring-physics 3D dot-particle morphing canvas.
 * Uses identical point indices across all 9 formations with staggered wave delay,
 * per-point spring velocity, depth shading, radial pulse on Listening/Searching,
 * and optional cursor repulsion.
 */
export function DotMorph({
  state = "converging",
  cyclePreset,
  cycleMs = 3400,
  size = 96,
  density,
  accent = false,
  ink = "auto",
  interactive = false,
  reduceMotion = false,
  className,
  label,
  onFps,
}: DotMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const effectiveDensity = density ?? (size >= 140 ? "stage" : "mini");
  const formations = effectiveDensity === "stage" ? STAGE_FORMATIONS : MINI_FORMATIONS;
  const count = effectiveDensity === "stage" ? STAGE_POINT_COUNT : MINI_POINT_COUNT;

  const [cycleIndex, setCycleIndex] = useState(0);
  const cycle = cyclePreset ? CYCLE_PRESETS[cyclePreset] : undefined;
  const effectiveState = cycle && cycle.length > 0 ? cycle[cycleIndex % cycle.length] : state;

  const targetStateRef = useRef<DotMorphState>(effectiveState);
  const morphTimeRef = useRef(0);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const reduceRef = useRef(reduceMotion);
  const onFpsRef = useRef(onFps);

  useEffect(() => {
    reduceRef.current = reduceMotion;
  }, [reduceMotion]);

  useEffect(() => {
    onFpsRef.current = onFps;
  }, [onFps]);

  useEffect(() => {
    if (!cyclePreset || reduceMotion) return;
    const sysReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (sysReduced) return;
    const id = window.setInterval(() => setCycleIndex((i) => i + 1), cycleMs);
    return () => window.clearInterval(id);
  }, [cyclePreset, cycleMs, reduceMotion]);

  useEffect(() => {
    if (targetStateRef.current !== effectiveState) {
      targetStateRef.current = effectiveState;
      morphTimeRef.current = performance.now();
    }
  }, [effectiveState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    // Live spring state per particle.
    const initial = formations[targetStateRef.current];
    const pxArr = new Float32Array(count);
    const pyArr = new Float32Array(count);
    const pzArr = new Float32Array(count);
    const vxArr = new Float32Array(count);
    const vyArr = new Float32Array(count);
    const vzArr = new Float32Array(count);
    const delayArr = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      pxArr[i] = initial[i][0];
      pyArr[i] = initial[i][1];
      pzArr[i] = initial[i][2];
      delayArr[i] = (i / count) * 280; // organic wave stagger
    }

    const sysReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = true;
    const start = performance.now();
    let last = start;
    let fpsFrames = 0;
    let fpsLast = start;

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - last) / 1000));
      last = now;
      const isReduced = reduceRef.current || sysReduced;

      // Live FPS reporter (updates ~every 500ms).
      if (onFpsRef.current && !isReduced) {
        fpsFrames++;
        if (now - fpsLast >= 500) {
          onFpsRef.current(Math.round((fpsFrames * 1000) / (now - fpsLast)));
          fpsFrames = 0;
          fpsLast = now;
        }
      }

      const style = getComputedStyle(canvas);
      const color =
        ink === "dark"
          ? "#14171a"
          : ink === "light"
            ? "#f2f4f5"
            : accent
              ? style.getPropertyValue("--color-accent").trim() || "#7fbf8c"
              : style.color || "#f2f4f5";

      const st = targetStateRef.current;
      const target = formations[st];
      const elapsed = isReduced ? 0.45 : (now - start) / 1000;
      const morphElapsed = now - morphTimeRef.current;

      // Rotation tuned per state so each silhouette reads unmistakably.
      const rotY = st === "listening" ? Math.sin(elapsed * 0.4) * 0.16 : st === "drafting" ? elapsed * 0.65 : elapsed * 0.48;
      const rotX =
        st === "listening"
          ? -0.2 + Math.sin(elapsed * 0.6) * 0.08
          : st === "planning"
            ? 0.42 + Math.sin(elapsed * 0.35) * 0.16
            : st === "drafting"
              ? Math.sin(elapsed * 0.5) * 0.25 + 0.32
              : Math.sin(elapsed * 0.3) * 0.2 + 0.18;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = color;

      const half = size / 2;
      const scale = size * 0.4;
      const springK = isReduced ? 100 : 28;
      const damping = isReduced ? 0.5 : 0.78;
      const ptr = pointerRef.current;

      for (let i = 0; i < count; i++) {
        // Spring settle toward target with staggered wave release.
        const active = isReduced || morphElapsed >= delayArr[i] * 0.75;
        let tx = target[i][0];
        let ty = target[i][1];
        let tz = target[i][2];

        if (!isReduced) {
          if (st === "dreaming") {
            tx += Math.sin(elapsed * 0.9 + i * 0.7) * 0.06;
            ty += Math.cos(elapsed * 0.8 + i * 0.5) * 0.06;
          } else if (st === "converging") {
            const breathe = 1 + Math.sin(elapsed * 3.0 + (i % 5) * 0.2) * 0.09;
            tx *= breathe;
            ty *= breathe;
            tz *= breathe;
          }
        }

        if (active) {
          if (isReduced) {
            pxArr[i] = tx;
            pyArr[i] = ty;
            pzArr[i] = tz;
            vxArr[i] = vyArr[i] = vzArr[i] = 0;
          } else {
            vxArr[i] = (vxArr[i] + (tx - pxArr[i]) * springK * dt) * damping;
            vyArr[i] = (vyArr[i] + (ty - pyArr[i]) * springK * dt) * damping;
            vzArr[i] = (vzArr[i] + (tz - pzArr[i]) * springK * dt) * damping;
            // Subtle swirl curl while morphing mid-flight for fluid liquid-like transition.
            if (morphElapsed < 650) {
              const swirl = (1 - morphElapsed / 650) * 0.55 * dt;
              const ox = pxArr[i];
              const oy = pyArr[i];
              vxArr[i] += -oy * swirl;
              vyArr[i] += ox * swirl;
            }
            pxArr[i] += vxArr[i] * dt * 6;
            pyArr[i] += vyArr[i] * dt * 6;
            pzArr[i] += vzArr[i] * dt * 6;
          }
        }

        const x0 = pxArr[i];
        const y0 = pyArr[i];
        const z0 = pzArr[i];

        const x1 = x0 * cosY - z0 * sinY;
        const z1 = x0 * sinY + z0 * cosY;
        const y2 = y0 * cosX - z1 * sinX;
        const z2 = y0 * sinX + z1 * cosX;

        const depth = Math.max(0, Math.min(1, (z2 + 1.25) / 2.5));
        const persp = 0.8 + depth * 0.34;
        let sx = half + x1 * scale * persp;
        let sy = half + y2 * scale * persp;

        // Interactive cursor parting ripple (matches Mull hover interaction!).
        if (interactive && ptr.active && !isReduced) {
          const dx = sx - ptr.x;
          const dy = sy - ptr.y;
          const dist = Math.hypot(dx, dy);
          const radius = size * 0.28;
          if (dist < radius && dist > 0.5) {
            const push = Math.pow(1 - dist / radius, 2) * (size * 0.14);
            sx += (dx / dist) * push;
            sy += (dy / dist) * push;
          }
        }

        // Dynamic wave brightness on Listening (concentric ripple) & Searching (scan band).
        let waveBoost = 0;
        if (!isReduced && st === "listening") {
          const radial = Math.hypot(x0, y0);
          const wave = Math.sin(radial * 10 - elapsed * 5.2);
          waveBoost = Math.max(0, wave) * 0.5;
        } else if (!isReduced && st === "searching") {
          const scanY = Math.sin(elapsed * 2.2) * 0.85;
          const diff = Math.abs(y0 - scanY);
          waveBoost = Math.max(0, 1 - diff * 3.8) * 0.55;
        }

        const baseDot = size >= 180 ? 0.7 : size >= 80 ? 0.6 : 0.48;
        const dotR = baseDot + depth * (size >= 180 ? 1.15 : size >= 80 ? 0.9 : 0.62) + waveBoost * (size >= 180 ? 0.65 : 0.2);

        ctx.globalAlpha = Math.max(0.14, Math.min(0.98, 0.16 + depth * 0.74 + waveBoost * 0.55));
        ctx.beginPath();
        ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!isReduced && visible && !document.hidden) {
        raf = requestAnimationFrame(draw);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        cancelAnimationFrame(raf);
        if (visible && !document.hidden) raf = requestAnimationFrame(draw);
      },
      { threshold: 0.01 },
    );
    observer.observe(canvas);

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && visible) raf = requestAnimationFrame(draw);
    };
    document.addEventListener("visibilitychange", onVisibility);

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [size, accent, ink, interactive, count, formations]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      onPointerMove={
        interactive
          ? (e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
            }
          : undefined
      }
      onPointerLeave={
        interactive
          ? () => {
              pointerRef.current.active = false;
            }
          : undefined
      }
      className={cn("block shrink-0", interactive && "cursor-crosshair", className)}
    />
  );
}

/** Compact pill status indicator pairing the live dot morph with text. */
export function DotMorphBadge({
  state = "converging",
  cyclePreset,
  text,
  accent = false,
  className,
}: {
  state?: DotMorphState;
  cyclePreset?: DotMorphPreset;
  text?: string;
  accent?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 border border-border bg-panel px-3 py-1.5 font-mono text-[12px] tracking-[0.06em] text-foreground",
        className,
      )}
    >
      <DotMorph state={state} cyclePreset={cyclePreset} size={24} density="mini" accent={accent} />
      <span>{text ?? STATE_LABELS[state]}</span>
    </span>
  );
}

/**
 * Full interactive Mull-style stage:
 * - Giant cursor-reactive spring-morphing 360-dot sphere
 * - 4 surrounding live floating UI chips (shimmer, terminal cursor, light inverted pill, live pulse dot)
 * - 9 live miniature animated thumbnails to switch states on click
 * - Real 60 fps readout + Reduce motion toggle
 */
export function DotMorphShowcase({ compact = false }: { compact?: boolean }) {
  const [active, setActive] = useState<DotMorphState>("reading");
  const [autoPlay, setAutoPlay] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [fps, setFps] = useState(60);

  useEffect(() => {
    if (!autoPlay || reduceMotion) return;
    const sysReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (sysReduced) return;
    const id = window.setInterval(() => {
      setActive((prev) => DOT_MORPH_STATES[(DOT_MORPH_STATES.indexOf(prev) + 1) % DOT_MORPH_STATES.length]);
    }, 3400);
    return () => window.clearInterval(id);
  }, [autoPlay, reduceMotion]);

  const choose = (s: DotMorphState) => {
    setAutoPlay(false);
    setActive(s);
  };

  return (
    <section
      aria-label="Interactive verification states"
      className="relative overflow-hidden border border-border bg-[#0b0c0e] text-[#f2f4f5]"
    >
      {/* Subtle studio vignette backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_44%,rgb(255_255_255/0.06),transparent_68%),radial-gradient(ellipse_40%_35%_at_20%_80%,rgb(127_191_140/0.05),transparent_70%)]"
      />

      {/* Top utility bar: badge + live FPS + Reduce motion toggle */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-3.5">
        <span className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 font-mono text-[10.5px] tracking-[0.14em] text-white/75 uppercase">
          Pipeline · 9 states
        </span>
        <div className="flex items-center gap-4 font-mono text-[11px] text-white/60">
          <span className="tabular-nums">{reduceMotion ? "0" : fps} fps</span>
          <label className="inline-flex cursor-pointer items-center gap-2 select-none">
            <span>Reduce motion</span>
            <button
              type="button"
              role="switch"
              aria-checked={reduceMotion}
              onClick={() => setReduceMotion((v) => !v)}
              className={cn(
                "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
                reduceMotion ? "border-accent bg-accent/30" : "border-white/20 bg-white/10",
              )}
            >
              <span
                className={cn(
                  "size-3.5 rounded-full bg-white transition-transform duration-200",
                  reduceMotion ? "translate-x-[18px]" : "translate-x-[2px]",
                )}
              />
            </button>
          </label>
        </div>
      </div>

      {/* Main animated stage with 4 floating live chips */}
      <div className={cn("relative mx-auto flex flex-col items-center justify-center px-5", compact ? "py-10 sm:py-12" : "py-14 sm:py-18")}>
        <div className="relative flex w-full max-w-3xl items-center justify-center">
          {/* Top-left floating dark glass chip */}
          <button
            type="button"
            onClick={() => choose("reading")}
            className="absolute top-0 left-0 z-10 hidden items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.06] py-1.5 pr-4 pl-2 text-xs text-white/85 shadow-[0_12px_32px_rgb(0_0_0/0.5)] backdrop-blur-md transition hover:border-white/25 hover:bg-white/[0.1] md:inline-flex"
          >
            <DotMorph state="reading" size={28} density="mini" ink="light" reduceMotion={reduceMotion} />
            <span className="mull-shimmer-text font-medium">Reading the problem…</span>
          </button>

          {/* Top-right floating terminal chip */}
          <button
            type="button"
            onClick={() => choose("drafting")}
            className="absolute top-2 right-0 z-10 hidden items-center gap-2.5 rounded-full border border-white/15 bg-black/80 py-1.5 pr-4 pl-2 font-mono text-[11.5px] text-white/90 shadow-[0_12px_32px_rgb(0_0_0/0.6)] backdrop-blur-md transition hover:border-white/30 md:inline-flex"
          >
            <DotMorph state="drafting" size={28} density="mini" ink="light" reduceMotion={reduceMotion} />
            <span>
              <span className="text-white/45">&gt;</span> verify --runner docker
              <span className="ml-1 inline-block h-3 w-1.5 bg-white/85 align-middle animate-[pulse_1s_steps(2)_infinite]" />
            </span>
          </button>

          {/* Bottom-left floating inverted white pill */}
          <button
            type="button"
            onClick={() => choose("searching")}
            className="absolute bottom-2 left-2 z-10 hidden items-center gap-2.5 rounded-full border border-white/90 bg-gradient-to-b from-[#f5f6f7] to-[#dcdfe3] py-1.5 pr-4 pl-2 text-xs font-medium text-[#14171a] shadow-[0_14px_34px_rgb(0_0_0/0.45)] transition hover:scale-[1.03] md:inline-flex"
          >
            <DotMorph state="searching" size={28} density="mini" ink="dark" reduceMotion={reduceMotion} />
            <span>Searching challenges</span>
          </button>

          {/* Bottom-right floating listening/live chip */}
          <button
            type="button"
            onClick={() => choose("listening")}
            className="absolute right-4 bottom-0 z-10 hidden items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.06] py-1.5 pr-3.5 pl-2 text-xs text-white/85 shadow-[0_12px_32px_rgb(0_0_0/0.5)] backdrop-blur-md transition hover:border-white/25 hover:bg-white/[0.1] md:inline-flex"
          >
            <DotMorph state="listening" size={28} density="mini" ink="light" reduceMotion={reduceMotion} />
            <span>Checking criteria…</span>
            <span aria-hidden className="ml-1 size-1.5 rounded-full bg-accent shadow-[0_0_8px_#7fbf8c] animate-pulse" />
          </button>

          {/* Center giant cursor-reactive morphing particle sphere */}
          <div className="relative flex flex-col items-center justify-center py-6">
            <DotMorph
              state={active}
              size={compact ? 220 : 256}
              density="stage"
              ink="light"
              interactive
              reduceMotion={reduceMotion}
              onFps={setFps}
              label={`Interactive dot formation: ${active}`}
            />
            <p
              key={active}
              className="mt-2 animate-fade-up text-2xl font-normal tracking-[-0.02em] text-white/80 sm:text-[26px]"
            >
              {STATE_LABELS[active]}
            </p>
          </div>
        </div>

        {/* 9 live miniature clickable state thumbnails */}
        <div
          className="mt-8 grid w-full max-w-4xl grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9"
          role="group"
          aria-label="Morph states"
        >
          {DOT_MORPH_STATES.map((s) => {
            const isSelected = s === active;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={isSelected}
                onClick={() => choose(s)}
                className={cn(
                  "group flex flex-col items-center gap-1.5 rounded-[10px] border px-2 py-2.5 text-[11px] transition-all duration-200",
                  isSelected
                    ? "border-white/25 bg-white/[0.1] text-white shadow-[0_0_24px_rgb(255_255_255/0.06)]"
                    : "border-transparent bg-transparent text-white/45 hover:border-white/10 hover:bg-white/[0.04] hover:text-white/80",
                )}
              >
                <DotMorph
                  state={s}
                  size={40}
                  density="mini"
                  ink="light"
                  reduceMotion={reduceMotion}
                  className={cn("transition-opacity", isSelected ? "opacity-100" : "opacity-65 group-hover:opacity-95")}
                />
                <span className="capitalize">{s}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
