import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";
import { getCurrentUser } from "@/modules/auth/dal";
import { PageTransition } from "@/components/motion/page-transition";
import { SpaceLauncher } from "@/components/space/space-launcher";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div aria-hidden className="app-backdrop" />
      <header className="glass sticky top-0 z-30 border-b border-border/60">
        <div className="mx-auto flex h-16 max-w-content items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav aria-label="Account" className="flex items-center gap-2">
            <Link href="/about" className="hidden px-2 text-sm text-muted hover:text-foreground sm:inline">How it works</Link>
            <Link href="/explore" className="hidden px-2 text-sm text-muted hover:text-foreground sm:inline">Explore</Link>
            <Suspense fallback={<SignedOutLinks />}>
              <HeaderAccount />
            </Suspense>
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      <Suspense fallback={null}>
        <SpaceLauncher />
      </Suspense>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-content flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© Techsoul</p>
          <div className="flex gap-5">
            <Link href="/about" className="hover:text-foreground">How it works</Link>
            <Link href="/community" className="hover:text-foreground">Community</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

async function HeaderAccount() {
  const user = await getCurrentUser();
  if (!user) return <SignedOutLinks />;
  return <ButtonLink href="/home" size="sm">Open Techsoul</ButtonLink>;
}

function SignedOutLinks() {
  return (
    <>
      <ButtonLink href="/login" variant="ghost" size="sm">Log in</ButtonLink>
      <ButtonLink href="/signup" size="sm">Sign up</ButtonLink>
    </>
  );
}
