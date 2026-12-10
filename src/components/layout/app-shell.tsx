import { Plus } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { postProblemHref } from "@/config/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { NavList } from "./nav-list";
import { SidebarNav } from "./sidebar-nav";

/**
 * Authenticated application frame (v1 §5): sidebar navigation on desktop,
 * compact top bar + drawer on mobile, and "Post a Problem" always within reach.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border px-3 py-5 lg:flex">
        <Logo href="/home" className="px-3" />
        <ButtonLink href={postProblemHref} className="mx-1">
          <Plus aria-hidden />
          Post a Problem
        </ButtonLink>
        <nav aria-label="Main" className="flex-1 overflow-y-auto">
          <Suspense fallback={<NavList />}>
            <SidebarNav />
          </Suspense>
        </nav>
        <p className="px-3 text-xs leading-relaxed text-subtle">
          Techsoul — early build
        </p>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-2 border-b border-border bg-white/95 px-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-1">
            <Suspense fallback={<div className="size-9" />}>
              <MobileNav />
            </Suspense>
            <Logo href="/home" />
          </div>
          <ButtonLink href={postProblemHref} size="sm">
            <Plus aria-hidden />
            Post
          </ButtonLink>
        </header>

        <main id="main" className="mx-auto w-full max-w-content flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
