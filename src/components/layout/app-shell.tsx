import { Plus } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { postProblemHref } from "@/config/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/states";
import { MobileAccount, SidebarAccount, UnreadBadge, VerifyEmailBanner } from "./account-menu";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { NavList } from "./nav-list";
import { SidebarNav } from "./sidebar-nav";
import { PageTransition } from "@/components/motion/page-transition";
import { SpaceLauncher } from "@/components/space/space-launcher";

/**
 * Application frame (v1 §5): sidebar navigation on desktop,
 * compact top bar + drawer on mobile, and "Post a Problem" always within reach.
 * Everything that reads the session streams in behind <Suspense> (Cache Components).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const badges = {
    "/notifications": (
      <Suspense fallback={null}>
        <UnreadBadge />
      </Suspense>
    ),
  };
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <div aria-hidden className="app-backdrop" />
      {/* Desktop sidebar */}
      <aside className="glass sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border/70 px-3 py-5 lg:flex">
        <Logo href="/home" className="px-3" />
        <ButtonLink href={postProblemHref} className="btn-sheen mx-1 shadow-[0_8px_24px_-12px_rgb(23_23_23/0.6)]">
          <Plus aria-hidden />
          Post a Problem
        </ButtonLink>
        <nav aria-label="Main" className="flex-1 overflow-y-auto">
          <Suspense fallback={<NavList />}>
            <SidebarNav badges={badges} />
          </Suspense>
        </nav>
        <Suspense fallback={<Skeleton className="h-24" />}>
          <SidebarAccount />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Mobile top bar */}
        <header className="glass sticky top-0 z-10 flex h-14 items-center justify-between gap-2 border-b border-border/70 px-3 lg:hidden">
          <div className="flex items-center gap-1">
            <Suspense fallback={<div className="size-9" />}>
              <MobileNav badges={badges} />
            </Suspense>
            <Logo href="/home" />
          </div>
          <div className="flex items-center gap-2">
            <ButtonLink href={postProblemHref} size="sm">
              <Plus aria-hidden />
              Post
            </ButtonLink>
            <Suspense fallback={<div className="size-8" />}>
              <MobileAccount />
            </Suspense>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-content flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Suspense fallback={null}>
            <VerifyEmailBanner />
          </Suspense>
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <Suspense fallback={null}>
        <SpaceLauncher />
      </Suspense>
    </div>
  );
}
