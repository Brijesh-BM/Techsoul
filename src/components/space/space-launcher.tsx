"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * The Space launcher: a small orbiting planet in the bottom-right corner on every page.
 * Opens /space. Hidden on Space itself and inside the editors (to avoid covering forms).
 * It pulses a few times after load and moves on hover only: it sits on every page, so it must not
 * keep the compositor busy while idle.
 */
export function SpaceLauncher() {
  const pathname = usePathname();
  if (pathname.startsWith("/space") || /\/edit$/.test(pathname) || pathname === "/problems/new") return null;
  return (
    <Link
      href="/space"
      aria-label="Open Space — explore problems as stars"
      className="group fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full bg-space py-1.5 pr-1.5 pl-1.5 text-white shadow-[0_12px_40px_-10px_rgb(5_7_11/0.7)] ring-1 ring-white/10 transition-all duration-500 ease-[var(--ease-out-expo)] hover:pl-4 focus-visible:pl-4"
    >
      <span className="max-w-0 overflow-hidden font-mono text-[11px] tracking-[0.3em] whitespace-nowrap opacity-0 transition-all duration-500 group-hover:max-w-24 group-hover:opacity-100 group-focus-visible:max-w-24 group-focus-visible:opacity-100">
        SPACE
      </span>
      <span className="relative flex size-11 items-center justify-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_30%_25%,#1b2a3a,#05070b_70%)]">
        {/* tiny stars */}
        <span aria-hidden className="absolute top-2 left-2.5 size-px rounded-full bg-white/80" />
        <span aria-hidden className="absolute right-2 bottom-3 size-px rounded-full bg-white/60" />
        <span aria-hidden className="absolute top-3.5 right-3 size-[1.5px] rounded-full bg-white/70" />
        {/* pulse */}
        <span aria-hidden className="absolute size-5 rounded-full border border-accent-glow/50 animate-pulse-ring [animation-iteration-count:3] group-hover:[animation-iteration-count:infinite]" />
        {/* planet */}
        <span aria-hidden className="relative size-4 rounded-full bg-[radial-gradient(circle_at_35%_30%,#c9f3d3,#527d5b_60%,#1d3324)] shadow-[0_0_14px_rgb(127_191_140/0.7)]" />
        {/* ring */}
        <span aria-hidden className="absolute h-1.5 w-7 rotate-[-18deg] rounded-[50%] border border-white/40" />
        {/* orbiting moon */}
        <span aria-hidden className="absolute inset-1.5 animate-orbit [animation-play-state:paused] group-hover:[animation-play-state:running] group-focus-visible:[animation-play-state:running]">
          <span className="absolute top-0 left-1/2 size-1 -translate-x-1/2 rounded-full bg-white shadow-[0_0_6px_white]" />
        </span>
      </span>
    </Link>
  );
}
