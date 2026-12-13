"use client";

import { Menu, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { postProblemHref } from "@/config/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "./logo";
import { NavList } from "./nav-list";

/** Slide-in navigation drawer for small screens (v1 §21.7). Uses native <dialog> for focus handling. */
export function MobileNav({ badges }: { badges?: Record<string, import("react").ReactNode> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
        aria-expanded={open}
        className="rounded-md p-2 text-foreground hover:bg-surface"
      >
        <Menu className="size-5" aria-hidden />
      </button>
      <dialog
        ref={ref}
        onClose={close}
        onClick={(event) => {
          if (event.target === ref.current) close();
        }}
        aria-label="Navigation"
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-border bg-panel p-0 shadow-overlay"
      >
        <div className="flex h-full flex-col gap-6 p-4">
          <div className="flex items-center justify-between">
            <Logo href="/home" />
            <button
              type="button"
              onClick={close}
              aria-label="Close navigation"
              className="rounded-md p-2 text-muted hover:bg-surface hover:text-foreground"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <ButtonLink href={postProblemHref} onClick={close} className="w-full">
            Post a Problem
          </ButtonLink>
          <nav aria-label="Main">
            <NavList pathname={pathname} onNavigate={close} badges={badges} />
          </nav>
          <Link
            href="/settings"
            onClick={close}
            className="mt-auto flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface hover:text-foreground"
          >
            <Settings className="size-4 text-subtle" aria-hidden /> Settings
          </Link>
        </div>
      </dialog>
    </>
  );
}
