"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

type NavItem = readonly [label: string, href: string];

/**
 * Refined public nav links with active-route underline (navbar.gallery)
 * and a GPU-composited scroll progress hairline (scrolltide.co).
 */
export function PublicNavLinks({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();
  return (
    <>
      {items.map(([label, href]) => {
        const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative hidden px-2.5 py-1.5 font-mono text-[12px] tracking-[0.12em] uppercase transition-colors lg:inline-flex",
              active ? "text-foreground" : "text-muted hover:text-foreground",
            )}
          >
            {label}
            {active && (
              <span
                aria-hidden
                className="absolute inset-x-2.5 -bottom-[1px] h-[2px] bg-accent"
              />
            )}
          </Link>
        );
      })}
    </>
  );
}

/** Thin 1px accent hairline along the bottom of the header that tracks scroll progress. */
export function HeaderScrollRule() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      ref={barRef}
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-accent/80 will-change-transform"
      style={{ transform: "scaleX(0)" }}
    />
  );
}
