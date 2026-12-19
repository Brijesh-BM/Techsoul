"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  reading: "Reading the problem…",
  recalling: "Recalling patterns…",
  weighing: "Weighing criteria…",
  searching: "Searching solutions…",
  drafting: "Drafting fix…",
  listening: "Listening…",
  planning: "Planning steps…",
  dreaming: "Exploring space…",
  converging: "Converging…",
};

const CYCLE_PRESETS = {
  loading: ["searching", "planning", "converging"],
  idle: ["searching", "dreaming", "weighing", "converging"],
  verify: ["reading", "weighing", "converging"],
} as const satisfies Record<string, readonly DotMorphState[]>;

export type DotMorphPreset = keyof typeof CYCLE_PRESETS;

const POINT_COUNT = 220;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

type Vec3 = readonly [number, number, number];

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Precomputes target 3D positions for all 9 formations using the exact same point indices. */
function buildFormations(count: number): Record<DotMorphState, Vec3[]> {
  const rnd = seeded(4242);

  // 1. Reading: crisp latitude/longitude sphere bands.
  const reading: Vec3[] = Array.from({ length: count }, (_, i) => {
    const rings = 9;
    const ring = i % rings;
    const idx = Math.floor(i / rings);
    const perRing = Math.ceil(count / rings);
    const phi = ((ring + 1) / (rings + 1)) * Math.PI - Math.PI / 2;
    const theta = (idx / perRing) * Math.PI * 2;
    const r = 0.88 * Math.cos(phi);
    return [Math.cos(theta) * r, Math.sin(phi) * 0.88, Math.sin(theta) * r];
  });

  // 2. Recalling: vertical double-helix / spring spiral.
  const recalling: Vec3[] = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const strand = i % 2 === 0 ? 0 : Math.PI;
    const angle = t * Math.PI * 6 + strand;
    const radius = 0.42;
    return [Math.cos(angle) * radius, (t - 0.5) * 1.55, Math.sin(angle) * radius];
  });

  // 3. Weighing: balanced tilted orbital gimbal rings.
  const weighing: Vec3[] = Array.from({ length: count }, (_, i) => {
    const group = i % 3;
    const theta = (Math.floor(i / 3) / Math.ceil(count / 3)) * Math.PI * 2;
    const r = 0.86;
    if (group === 0) return [Math.cos(theta) * r, Math.sin(theta) * r * 0.25, Math.sin(theta) * r * 0.96];
    if (group === 1) return [Math.cos(theta) * r * 0.92, Math.sin(theta) * r * 0.78, Math.sin(theta) * r * 0.28];
    return [Math.cos(theta) * 0.26, Math.sin(theta) * 0.26, 0];
  });

  // 4. Searching: Fibonacci sphere with even uniform distribution.
  const searching: Vec3[] = Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = GOLDEN * i;
    return [Math.cos(theta) * r * 0.88, y * 0.88, Math.sin(theta) * r * 0.88];
  });

  // 5. Drafting: toroidal vortex ring.
  const drafting: Vec3[] = Array.from({ length: count }, (_, i) => {
    const u = (i / count) * Math.PI * 2 * 7;
    const v = (i / count) * Math.PI * 2;
    const major = 0.62;
    const minor = 0.24;
    const x = (major + minor * Math.cos(u)) * Math.cos(v);
    const z = (major + minor * Math.cos(u)) * Math.sin(v);
    const y = minor * Math.sin(u);
    return [x, y, z];
  });

  // 6. Listening: concentric flat acoustic ripple discs.
  const listening: Vec3[] = Array.from({ length: count }, (_, i) => {
    const rings = 5;
    const ring = i % rings;
    const perRing = Math.ceil(count / rings);
    const theta = (Math.floor(i / rings) / perRing) * Math.PI * 2;
    const r = 0.2 + (ring / (rings - 1)) * 0.72;
    return [Math.cos(theta) * r, Math.sin(ring * 1.4) * 0.08, Math.sin(theta) * r];
  });

  // 7. Planning: crisp octahedron wireframe edges.
  const vertices: Vec3[] = [
    [0, 0.96, 0],
    [0, -0.96, 0],
    [0.86, 0, 0],
    [-0.86, 0, 0],
    [0, 0, 0.86],
    [0, 0, -0.86],
  ];
  const edges: readonly [number, number][] = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ];
  const planning: Vec3[] = Array.from({ length: count }, (_, i) => {
    const [aIdx, bIdx] = edges[i % edges.length];
    const t = Math.floor(i / edges.length) / Math.max(1, Math.floor(count / edges.length));
    const a = vertices[aIdx];
    const b = vertices[bIdx];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  });

  // 8. Dreaming: loose floating spherical cloud.
  const dreaming: Vec3[] = Array.from({ length: count }, () => {
    const u = rnd() * 2 - 1;
    const theta = rnd() * Math.PI * 2;
    const r = (0.35 + rnd() * 0.65) * 0.95;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    return [Math.cos(theta) * s * r, u * r, Math.sin(theta) * s * r];
  });

  // 9. Converging: dense luminous core with faint outer halo.
  const converging: Vec3[] = Array.from({ length: count }, (_, i) => {
    const u = rnd() * 2 - 1;
    const theta = rnd() * Math.PI * 2;
    const isHalo = i % 7 === 0;
    const r = isHalo ? 0.45 + rnd() * 0.42 : Math.pow(rnd(), 1.8) * 0.38;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    return [Math.cos(theta) * s * r, u * r, Math.sin(theta) * s * r];
  });

  return { reading, recalling, weighing, searching, drafting, listening, planning, dreaming, converging };
}

const FORMATIONS = buildFormations(POINT_COUNT);

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export type DotMorphProps = {
  state?: DotMorphState;
  /** Built-in cycle preset (safe to pass from Server Components without recreating arrays). */
  cyclePreset?: DotMorphPreset;
  cycleMs?: number;
  size?: number;
  /** Color mode: inherits text color by default, or forces accent green. */
  accent?: boolean;
  className?: string;
  label?: string;
};

/**
 * 3D dot-particle morphing indicator drawn from the exact same 220 points across 9 formations.
 * Pauses offscreen and in hidden tabs; renders a crisp static frame under prefers-reduced-motion.
 */
export function DotMorph({
  state = "converging",
  cyclePreset,
  cycleMs = 2600,
  size = 96,
  accent = false,
  className,
  label,
}: DotMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeStateRef = useRef<DotMorphState>(state);
  const fromRef = useRef<Vec3[]>(FORMATIONS[state]);
  const toRef = useRef<Vec3[]>(FORMATIONS[state]);
  const morphStartRef = useRef(0);
  const [cycleIndex, setCycleIndex] = useState(0);

  const cycle = cyclePreset ? CYCLE_PRESETS[cyclePreset] : undefined;
  const effectiveState = cycle && cycle.length > 0 ? cycle[cycleIndex % cycle.length] : state;

  useEffect(() => {
    if (!cyclePreset) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const id = window.setInterval(() => setCycleIndex((i) => i + 1), cycleMs);
    return () => window.clearInterval(id);
  }, [cyclePreset, cycleMs]);

  useEffect(() => {
    if (activeStateRef.current === effectiveState) return;
    fromRef.current = toRef.current;
    toRef.current = FORMATIONS[effectiveState];
    morphStartRef.current = performance.now();
    activeStateRef.current = effectiveState;
  }, [effectiveState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = true;
    const start = performance.now();

    const draw = (now: number) => {
      const style = getComputedStyle(canvas);
      const color = accent ? (style.getPropertyValue("--color-accent").trim() || style.color) : style.color;

      const morphDuration = 720;
      const mp = reduced ? 1 : Math.min(1, (now - morphStartRef.current) / morphDuration);
      const ease = easeInOutCubic(mp);

      const elapsed = reduced ? 0.6 : (now - start) / 1000;
      const rotY = elapsed * 0.55;
      const rotX = Math.sin(elapsed * 0.35) * 0.25 + 0.18;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = color;

      const half = size / 2;
      const scale = size * 0.39;
      const from = fromRef.current;
      const to = toRef.current;
      const pulse = activeStateRef.current === "converging" && !reduced ? 1 + Math.sin(elapsed * 3.1) * 0.08 : 1;

      for (let i = 0; i < POINT_COUNT; i++) {
        const fx = from[i][0];
        const fy = from[i][1];
        const fz = from[i][2];
        const tx = to[i][0];
        const ty = to[i][1];
        const tz = to[i][2];

        const x0 = (fx + (tx - fx) * ease) * pulse;
        const y0 = (fy + (ty - fy) * ease) * pulse;
        const z0 = (fz + (tz - fz) * ease) * pulse;

        const x1 = x0 * cosY - z0 * sinY;
        const z1 = x0 * sinY + z0 * cosY;
        const y2 = y0 * cosX - z1 * sinX;
        const z2 = y0 * sinX + z1 * cosX;

        const depth = (z2 + 1.4) / 2.8;
        const px = half + x1 * scale * (0.85 + depth * 0.25);
        const py = half + y2 * scale * (0.85 + depth * 0.25);
        const dotR = Math.max(0.55, (size / 96) * (0.7 + depth * 1.15));

        ctx.globalAlpha = Math.max(0.18, Math.min(0.95, 0.2 + depth * 0.8));
        ctx.beginPath();
        ctx.arc(px, py, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!reduced && visible && !document.hidden) {
        raf = requestAnimationFrame(draw);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        cancelAnimationFrame(raf);
        if (visible && !document.hidden && !reduced) {
          raf = requestAnimationFrame(draw);
        }
      },
      { threshold: 0.01 },
    );
    observer.observe(canvas);

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && visible && !reduced) {
        raf = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    draw(performance.now());

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [size, accent]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("block shrink-0", className)}
    />
  );
}

/** Compact pill status indicator pairing the live dot morph with text (great for buttons & loaders). */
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
      <DotMorph state={state} cyclePreset={cyclePreset} size={24} accent={accent} />
      <span>{text ?? STATE_LABELS[state]}</span>
    </span>
  );
}

/** Interactive 9-state showcase allowing visitors to morph the exact same points between formations. */
export function DotMorphShowcase() {
  const [active, setActive] = useState<DotMorphState>("converging");
  const states = useMemo(() => DOT_MORPH_STATES, []);

  return (
    <div className="flex flex-col items-center gap-8 border border-border bg-panel p-8 sm:p-10">
      <div className="flex flex-col items-center gap-4">
        <DotMorph state={active} size={148} accent label={`Morphing dot formation: ${active}`} />
        <p className="font-mono text-[13px] tracking-[0.08em] text-muted uppercase">
          {STATE_LABELS[active]}
        </p>
      </div>
      <div className="grid w-full grid-cols-3 gap-px border border-border bg-border sm:grid-cols-5 lg:grid-cols-9" role="group" aria-label="Morph states">
        {states.map((s) => {
          const isSelected = s === active;
          return (
            <button
              key={s}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setActive(s)}
              className={cn(
                "flex flex-col items-center gap-2 px-2 py-3 font-mono text-[10.5px] tracking-[0.08em] uppercase transition-colors",
                isSelected ? "bg-foreground text-background" : "bg-panel text-muted hover:bg-surface hover:text-foreground",
              )}
            >
              <DotMorph state={s} size={30} accent={isSelected} />
              <span>{s}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
