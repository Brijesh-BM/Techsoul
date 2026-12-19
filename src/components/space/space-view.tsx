"use client";

import { List, Minus, Plus, Search, Scan, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hash32 } from "@/lib/codename";
import { cn } from "@/lib/cn";
import type { SpaceProblem } from "@/modules/discovery/space";

/* ── Visual language ───────────────────────────────────────────── */

const NEBULA = ["#4f9a63", "#3f8fa6", "#7a68c2", "#b98a3a", "#b4607a", "#4a7fc9", "#8aa63f", "#6b7a8f"];
const STATUS: Record<string, { color: string; label: string }> = {
  OPEN: { color: "#8ff0a8", label: "Open" },
  IN_PROGRESS: { color: "#7fd6ff", label: "In progress" },
  UNDER_REVIEW: { color: "#ffd27a", label: "Under review" },
  STALE: { color: "#9aa3ad", label: "Stale" },
  RESOLVED: { color: "#fff4d6", label: "Resolved" },
  CLOSED: { color: "#6f7782", label: "Closed" },
};
const statusOf = (s: string) => STATUS[s] ?? STATUS.OPEN;

/* ── World layout: one constellation per domain ────────────────── */

type Placed = SpaceProblem & { x: number; y: number; r: number; color: string; cluster: number; links: number[] };
type Cluster = { slug: string; name: string; x: number; y: number; color: string; count: number };

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

function layout(problems: SpaceProblem[], domains: { slug: string; name: string }[]) {
  const used = domains.filter((d) => problems.some((p) => p.domain === d.slug));
  const ringR = 520 + used.length * 40;
  const clusters: Cluster[] = used.map((d, i) => {
    const a = (i / Math.max(1, used.length)) * Math.PI * 2 - Math.PI / 2;
    return { slug: d.slug, name: d.name, x: Math.cos(a) * ringR, y: Math.sin(a) * ringR * 0.72, color: NEBULA[i % NEBULA.length], count: 0 };
  });
  const index = new Map(clusters.map((c, i) => [c.slug, i]));
  const placed: Placed[] = problems.map((p) => {
    const ci = index.get(p.domain) ?? 0;
    const c = clusters[ci];
    const n = c.count++;
    const h = hash32(p.id);
    const dist = 34 * Math.sqrt(n + 1) + (h % 17);
    const angle = n * GOLDEN + ((h >>> 8) % 100) / 60;
    return {
      ...p,
      cluster: ci,
      x: c.x + Math.cos(angle) * dist,
      y: c.y + Math.sin(angle) * dist,
      r: 2.6 + Math.log2(1 + p.activity) * 1.3,
      color: statusOf(p.status).color,
      links: [],
    };
  });
  // Constellation lines: each star links to its two nearest neighbours in the same cluster.
  for (let i = 0; i < placed.length; i++) {
    const a = placed[i];
    const near = placed
      .map((b, j) => ({ j, d: b.cluster === a.cluster && j !== i ? (a.x - b.x) ** 2 + (a.y - b.y) ** 2 : Infinity }))
      .sort((p, q) => p.d - q.d)
      .slice(0, 2)
      .filter((n) => Number.isFinite(n.d) && n.d < 120 ** 2);
    a.links = near.map((n) => n.j).filter((j) => j > i);
  }
  // Bounds of every star (plus room for glows and labels), used to frame the whole map.
  const xs = placed.map((p) => p.x);
  const ys = placed.map((p) => p.y);
  const pad = 70;
  const bounds = placed.length
    ? { minX: Math.min(...xs) - pad, maxX: Math.max(...xs) + pad, minY: Math.min(...ys) - pad - 30, maxY: Math.max(...ys) + pad }
    : { minX: -ringR, maxX: ringR, minY: -ringR, maxY: ringR };
  return { placed, clusters, bounds };
}

type Bounds = { minX: number; maxX: number; minY: number; maxY: number };

/** Camera that shows every star inside the area left free by the HUD (header above, legend below). */
function frame(bounds: Bounds, w: number, h: number) {
  const top = w < 640 ? 230 : 150;
  const bottom = 80;
  const side = w < 640 ? 70 : 72;
  const availW = Math.max(120, w - side * 2);
  const availH = Math.max(120, h - top - bottom);
  const zoom = Math.min(availW / (bounds.maxX - bounds.minX), availH / (bounds.maxY - bounds.minY), 1.4);
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  // The free area's centre sits (top - bottom) / 2 px below the screen centre.
  return { x: cx, y: cy - (top - bottom) / 2 / zoom, zoom };
}

/* ── Background starfield (screen space, parallax layers) ──────── */

type BgStar = { x: number; y: number; z: number; tw: number; ph: number };
function makeBackground(count: number): BgStar[] {
  const stars: BgStar[] = [];
  let seed = 1337;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  for (let i = 0; i < count; i++) stars.push({ x: rnd(), y: rnd(), z: 0.15 + rnd() * 0.85, tw: 0.6 + rnd() * 2.2, ph: rnd() * Math.PI * 2 });
  return stars;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ── Component ─────────────────────────────────────────────────── */

export function SpaceView({ problems, domains }: { problems: SpaceProblem[]; domains: { slug: string; name: string }[] }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { placed, clusters, bounds } = useMemo(() => layout(problems, domains), [problems, domains]);
  const background = useMemo(() => makeBackground(900), []);

  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<string | null>(null);
  const [hover, setHover] = useState<{ star: Placed; sx: number; sy: number } | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [warping, setWarping] = useState<Placed | null>(null);

  const cam = useRef({ x: 0, y: 0, zoom: 0.5, tx: 0, ty: 0, tzoom: 0.5 });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<number | null>(null);
  const warp = useRef<{ star: Placed; start: number; from: { x: number; y: number; zoom: number } } | null>(null);
  const reduced = useRef(false);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return new Set(
      placed
        .filter((p) => (!domain || p.domain === domain) && (!q || p.title.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.tech.some((t) => t.toLowerCase().includes(q))))
        .map((p) => p.id),
    );
  }, [placed, query, domain]);
  const filtering = Boolean(query.trim() || domain);
  // The render loop reads live UI state through a ref, so it never restarts (camera keeps its place).
  const live = useRef({ matches, filtering, domain, query, hovered: null as string | null });
  useEffect(() => {
    live.current = { matches, filtering, domain, query, hovered: hover?.star.id ?? null };
  });

  const fit = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const f = frame(bounds, c.clientWidth, c.clientHeight);
    Object.assign(cam.current, { tx: f.x, ty: f.y, tzoom: f.zoom });
  }, [bounds]);

  const focusCluster = (slug: string | null) => {
    setDomain(slug);
    const cl = clusters.find((c) => c.slug === slug);
    if (cl) Object.assign(cam.current, { tx: cl.x, ty: cl.y, tzoom: 1.6 });
    else fit();
  };

  /* Fly to a problem: camera dive, hyperspace, then navigate. */
  const fly = useCallback(
    (star: Placed) => {
      if (warp.current) return;
      router.prefetch(`/problems/${star.id}`);
      try {
        sessionStorage.setItem("ts:warp", star.id);
      } catch {}
      if (reduced.current) {
        router.push(`/problems/${star.id}`);
        return;
      }
      const c = cam.current;
      warp.current = { star, start: performance.now(), from: { x: c.x, y: c.y, zoom: c.zoom } };
      setWarping(star);
      setHover(null);
      window.setTimeout(() => router.push(`/problems/${star.id}`), 1350);
    },
    [router],
  );

  /* Render loop */
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    };
    resize();
    const f = frame(bounds, w, h);
    Object.assign(cam.current, { x: f.x, y: f.y, tx: f.x, ty: f.y, zoom: f.zoom * 0.6, tzoom: f.zoom });
    window.addEventListener("resize", resize);

    let shooting: { x: number; y: number; vx: number; vy: number; life: number } | null = null;

    const draw = (now: number) => {
      const c = cam.current;
      const { matches, filtering, domain, query, hovered } = live.current;
      const t = now / 1000;
      // Camera easing (or scripted warp).
      let streak = 0;
      if (warp.current) {
        const p = Math.min(1, (now - warp.current.start) / 650);
        const e = easeInOut(p);
        c.x = warp.current.from.x + (warp.current.star.x - warp.current.from.x) * e;
        c.y = warp.current.from.y + (warp.current.star.y - warp.current.from.y) * e;
        c.zoom = warp.current.from.zoom + (5 - warp.current.from.zoom) * e;
        streak = Math.max(0, Math.min(1, (now - warp.current.start - 600) / 700));
      } else {
        c.x += (c.tx - c.x) * 0.12;
        c.y += (c.ty - c.y) * 0.12;
        c.zoom += (c.tzoom - c.zoom) * 0.12;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.75);
      bg.addColorStop(0, "#0b1018");
      bg.addColorStop(1, "#04060a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Parallax starfield; during the warp the stars stretch into hyperspace streaks.
      for (const s of background) {
        const px = ((((s.x * w - c.x * 0.05 * s.z) % w) + w) % w);
        const py = ((((s.y * h - c.y * 0.05 * s.z) % h) + h) % h);
        const tw = reduced.current ? 0.8 : 0.55 + 0.45 * Math.sin(t * s.tw + s.ph);
        if (streak > 0) {
          const dx = px - w / 2;
          const dy = py - h / 2;
          const len = streak * streak * 0.9;
          ctx.strokeStyle = `rgba(200,225,255,${0.25 + 0.6 * s.z * streak})`;
          ctx.lineWidth = s.z * 1.4;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + dx * len, py + dy * len);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(220,232,255,${tw * s.z * 0.9})`;
          ctx.fillRect(px, py, s.z * 1.6, s.z * 1.6);
        }
      }

      // Occasional shooting star.
      if (!reduced.current && !warp.current) {
        if (!shooting && Math.random() < 0.004) shooting = { x: Math.random() * w, y: Math.random() * h * 0.4, vx: 9 + Math.random() * 6, vy: 3 + Math.random() * 3, life: 1 };
        if (shooting) {
          const g = ctx.createLinearGradient(shooting.x, shooting.y, shooting.x - shooting.vx * 9, shooting.y - shooting.vy * 9);
          g.addColorStop(0, `rgba(255,255,255,${shooting.life})`);
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(shooting.x, shooting.y);
          ctx.lineTo(shooting.x - shooting.vx * 9, shooting.y - shooting.vy * 9);
          ctx.stroke();
          shooting.x += shooting.vx;
          shooting.y += shooting.vy;
          shooting.life -= 0.018;
          if (shooting.life <= 0) shooting = null;
        }
      }

      const sx = (x: number) => (x - c.x) * c.zoom + w / 2;
      const sy = (y: number) => (y - c.y) * c.zoom + h / 2;

      // Domain nebulae.
      for (const cl of clusters) {
        const x = sx(cl.x);
        const y = sy(cl.y);
        const rad = 340 * c.zoom;
        const dim = domain && domain !== cl.slug ? 0.35 : 1;
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, hexA(cl.color, 0.2 * dim));
        g.addColorStop(0.5, hexA(cl.color, 0.07 * dim));
        g.addColorStop(1, hexA(cl.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Constellation lines.
      ctx.lineWidth = 1;
      for (const a of placed) {
        for (const j of a.links) {
          const b = placed[j];
          const on = !filtering || (matches.has(a.id) && matches.has(b.id));
          ctx.strokeStyle = `rgba(170,200,255,${on ? 0.14 : 0.03})`;
          ctx.beginPath();
          ctx.moveTo(sx(a.x), sy(a.y));
          ctx.lineTo(sx(b.x), sy(b.y));
          ctx.stroke();
        }
      }

      // Problem stars.
      for (const p of placed) {
        const x = sx(p.x);
        const y = sy(p.y);
        if (x < -40 || y < -40 || x > w + 40 || y > h + 40) continue;
        const on = !filtering || matches.has(p.id);
        const pulse = reduced.current ? 1 : 1 + 0.12 * Math.sin(t * 2 + (hash32(p.id) % 10));
        const radius = p.r * Math.sqrt(c.zoom) * pulse * (p.id === hovered ? 1.6 : 1) * (on ? 1 : 0.7);
        const alpha = on ? 1 : 0.18;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 5);
        glow.addColorStop(0, hexA(p.color, 0.55 * alpha));
        glow.addColorStop(1, hexA(p.color, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, radius * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hexA("#ffffff", 0.95 * alpha);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.8, radius * 0.55), 0, Math.PI * 2);
        ctx.fill();
        if (p.id === hovered || (filtering && on && query)) {
          ctx.strokeStyle = hexA(p.color, 0.8);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, y, radius * 2.4 + (reduced.current ? 0 : Math.sin(t * 4) * 1.5), 0, Math.PI * 2);
          ctx.stroke();
        }
        if (c.zoom > 1.35 && on) {
          ctx.font = "500 10px var(--font-geist-mono), monospace";
          ctx.fillStyle = "rgba(220,232,255,0.7)";
          ctx.fillText(p.code, x + radius + 6, y + 3);
        }
      }

      // Domain labels.
      ctx.textAlign = "center";
      for (const cl of clusters) {
        const dim = domain && domain !== cl.slug ? 0.3 : 0.85;
        ctx.font = "600 12px var(--font-geist-sans), sans-serif";
        ctx.fillStyle = `rgba(235,242,255,${dim})`;
        ctx.fillText(cl.name.toUpperCase(), sx(cl.x), sy(cl.y) - 250 * c.zoom - 8);
      }
      ctx.textAlign = "start";

      // Warp flash.
      if (streak > 0.6) {
        ctx.fillStyle = `rgba(235,245,255,${(streak - 0.6) / 0.4})`;
        ctx.fillRect(0, 0, w, h);
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(draw);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [background, clusters, placed, bounds]);

  /* Keyboard: Escape leaves Space. */
  useEffect(() => {
    const el = rootRef.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !listOpen) router.push("/explore");
    };
    window.addEventListener("keydown", onKey);
    el?.setAttribute("data-space-ready", "true");
    return () => {
      el?.removeAttribute("data-space-ready");
      window.removeEventListener("keydown", onKey);
    };
  }, [router, listOpen]);

  /* Hit testing */
  const starAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const c = cam.current;
    const wx = (clientX - rect.left - rect.width / 2) / c.zoom + c.x;
    const wy = (clientY - rect.top - rect.height / 2) / c.zoom + c.y;
    let best: Placed | null = null;
    let bestD = Infinity;
    for (const p of placed) {
      if (filtering && !matches.has(p.id)) continue;
      const d = Math.hypot(p.x - wx, p.y - wy) * c.zoom;
      if (d < Math.max(10, p.r * Math.sqrt(c.zoom) * 2.5) && d < bestD) {
        best = p;
        bestD = d;
      }
    }
    return best;
  };

  const zoomAt = (factor: number, clientX?: number, clientY?: number) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const c = cam.current;
    const nz = Math.min(5, Math.max(0.1, c.tzoom * factor));
    if (clientX !== undefined && clientY !== undefined) {
      const ox = clientX - rect.left - rect.width / 2;
      const oy = clientY - rect.top - rect.height / 2;
      c.tx += ox / c.tzoom - ox / nz;
      c.ty += oy / c.tzoom - oy / nz;
    }
    c.tzoom = nz;
  };

  return (
    <div ref={rootRef} className="fixed inset-0 overflow-hidden bg-space text-white select-none">
      <canvas
        ref={canvasRef}
        aria-hidden
        className={cn("absolute inset-0 size-full touch-none", hover ? "cursor-pointer" : "cursor-grab active:cursor-grabbing")}
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          drag.current = { x: e.clientX, y: e.clientY, moved: false };
        }}
        onPointerMove={(e) => {
          const prev = pointers.current.get(e.pointerId);
          if (prev) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.current.size === 2) {
            const [a, b] = [...pointers.current.values()];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (pinch.current) zoomAt(d / pinch.current, (a.x + b.x) / 2, (a.y + b.y) / 2);
            pinch.current = d;
            return;
          }
          if (drag.current && prev && !warp.current) {
            const dx = e.clientX - prev.x;
            const dy = e.clientY - prev.y;
            if (Math.abs(e.clientX - drag.current.x) + Math.abs(e.clientY - drag.current.y) > 4) drag.current.moved = true;
            cam.current.tx -= dx / cam.current.zoom;
            cam.current.ty -= dy / cam.current.zoom;
            return;
          }
          const s = starAt(e.clientX, e.clientY);
          setHover(s ? { star: s, sx: e.clientX, sy: e.clientY } : null);
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId);
          if (pointers.current.size < 2) pinch.current = null;
          const d = drag.current;
          drag.current = null;
          if (d && !d.moved) {
            const s = starAt(e.clientX, e.clientY);
            if (s) fly(s);
          }
        }}
        onPointerLeave={() => setHover(null)}
        onWheel={(e) => zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY)}
      />

      {/* HUD: title and exit */}
      <header className={cn("pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4 sm:p-6 transition-opacity duration-500", warping && "opacity-0")}>
        <div className="pointer-events-auto animate-fade-up">
          <p className="font-mono text-[11px] tracking-[0.3em] text-white/50 uppercase">Techsoul</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Space</h1>
          <p className="mt-1 hidden text-sm text-white/60 sm:block">
            {placed.length} problems across {clusters.length} domains. Click a star to fly to it.
          </p>
        </div>
        <Link href="/explore" className="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-white/15 bg-white/5 backdrop-blur transition hover:bg-white/15" aria-label="Leave Space">
          <X className="size-4" aria-hidden />
        </Link>
      </header>

      {/* HUD: search and domain chips */}
      <div className={cn("absolute inset-x-0 top-28 flex flex-col items-center gap-3 px-4 transition-opacity duration-500 sm:top-6", warping && "opacity-0")}>
        <label className="flex w-full max-w-sm items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 backdrop-blur focus-within:border-white/40">
          <Search className="size-4 text-white/50" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a codename, title or technology"
            aria-label="Search problems in Space"
            className="w-full bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
          />
        </label>
        <div className="-mx-4 flex w-screen max-w-3xl gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:w-auto sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0" role="group" aria-label="Domains">
          <Chip active={!domain} onClick={() => focusCluster(null)}>All</Chip>
          {clusters.map((c) => (
            <Chip key={c.slug} active={domain === c.slug} color={c.color} onClick={() => focusCluster(domain === c.slug ? null : c.slug)}>
              {c.name} <span className="text-white/40">{c.count}</span>
            </Chip>
          ))}
        </div>
      </div>

      {/* Hover card */}
      {hover && !warping && (
        <div
          className="pointer-events-none absolute z-10 w-72 animate-fade-up rounded-xl border border-white/15 bg-[#0d1420]/85 p-3.5 shadow-2xl backdrop-blur-md"
          style={{ left: Math.min(hover.sx + 18, (typeof window === "undefined" ? 0 : window.innerWidth) - 300), top: hover.sy + 18 }}
        >
          <p className="font-mono text-[11px] tracking-widest" style={{ color: hover.star.color }}>{hover.star.code}</p>
          <p className="mt-1 text-sm leading-snug font-medium">{hover.star.title}</p>
          <p className="mt-2 text-xs text-white/55">
            {hover.star.domainName} · {statusOf(hover.star.status).label} · {hover.star.participants} working · {hover.star.solutions} solutions
          </p>
          {hover.star.tech.length > 0 && <p className="mt-1.5 font-mono text-[10px] text-white/40">{hover.star.tech.join(" · ")}</p>}
        </div>
      )}

      {/* HUD: legend */}
      <div className={cn("absolute bottom-4 left-4 hidden gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[11px] text-white/60 backdrop-blur sm:flex transition-opacity", warping && "opacity-0")}>
        {Object.entries(STATUS).slice(0, 5).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1.5"><span className="size-1.5 rounded-full" style={{ background: v.color, boxShadow: `0 0 8px ${v.color}` }} />{v.label}</span>
        ))}
        <span className="text-white/35">Drag · scroll to zoom · Esc to leave</span>
      </div>

      {/* HUD: controls */}
      <div className={cn("absolute right-4 bottom-4 flex flex-col gap-1.5 transition-opacity", warping && "opacity-0")}>
        <HudButton label="Zoom in" onClick={() => zoomAt(1.4)}><Plus className="size-4" aria-hidden /></HudButton>
        <HudButton label="Zoom out" onClick={() => zoomAt(1 / 1.4)}><Minus className="size-4" aria-hidden /></HudButton>
        <HudButton label="Show everything" onClick={() => focusCluster(null)}><Scan className="size-4" aria-hidden /></HudButton>
        <HudButton label="List view" onClick={() => setListOpen(true)}><List className="size-4" aria-hidden /></HudButton>
      </div>

      {/* Accessible list view (also used on small screens). */}
      {listOpen && (
        <div role="dialog" aria-modal="true" aria-label="Problems in Space" className="absolute inset-y-0 right-0 z-20 flex w-full max-w-md animate-fade-up flex-col border-l border-white/10 bg-[#070b12]/95 backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-white/10 p-4">
            <p className="text-sm font-medium">{matches.size} problems</p>
            <button type="button" onClick={() => setListOpen(false)} className="rounded-full p-2 hover:bg-white/10" aria-label="Close list" autoFocus>
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <ul className="flex-1 overflow-y-auto p-2">
            {placed.filter((p) => matches.has(p.id)).map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => { setListOpen(false); fly(p); }} className="flex w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2.5 text-left hover:bg-white/5 focus-visible:bg-white/10">
                  <span className="font-mono text-[11px] tracking-widest" style={{ color: p.color }}>{p.code}</span>
                  <span className="text-sm text-white/90">{p.title}</span>
                  <span className="text-xs text-white/45">{p.domainName} · {statusOf(p.status).label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Warp caption */}
      {warping && (
        <div className="pointer-events-none absolute inset-x-0 bottom-16 flex flex-col items-center gap-1 text-center animate-fade-up" role="status">
          <p className="font-mono text-xs tracking-[0.35em] text-white/70">JUMPING TO</p>
          <p className="font-mono text-lg tracking-widest" style={{ color: warping.color }}>{warping.code}</p>
        </div>
      )}
    </div>
  );
}

function Chip({ active, color, onClick, children }: { active: boolean; color?: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs whitespace-nowrap backdrop-blur transition",
        active ? "border-white/50 bg-white/15 text-white" : "border-white/10 bg-white/5 text-white/70 hover:border-white/30 hover:text-white",
      )}
    >
      {color && <span className="size-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />}
      {children}
    </button>
  );
}

function HudButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="flex size-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 backdrop-blur transition hover:bg-white/15 hover:text-white">
      {children}
    </button>
  );
}

function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
}
