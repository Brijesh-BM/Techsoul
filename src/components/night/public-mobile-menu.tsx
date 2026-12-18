"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Public-site navigation below the large breakpoint: a menu button and a full-width panel of links. */
export function PublicMobileMenu({ links }: { links: readonly (readonly [string, string])[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="public-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
        className="grid size-10 place-items-center border border-border-strong transition-colors hover:border-foreground/60"
      >
        {open ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
      </button>
      {open && (
        <div id="public-menu" className="absolute inset-x-3 top-[4.6rem] border border-border bg-background p-2 shadow-lift sm:inset-x-5">
          <ul className="flex flex-col">
            {[...links, ["Log in", "/login"] as const].map(([label, href], i) => (
              <li key={href} className="border-b border-border last:border-b-0">
                <Link
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  className="flex items-center justify-between px-3 py-3.5 font-mono text-[13px] tracking-[0.1em] uppercase transition-colors hover:text-accent aria-[current=page]:text-accent"
                >
                  {label}
                  <span className="text-[11px] text-subtle">[{String(i + 1).padStart(2, "0")}]</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
