import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/layout/logo";
import { PageTransition } from "@/components/motion/page-transition";
import { BracketLink } from "@/components/night/bracket-link";
import { SideTab } from "@/components/night/side-tab";
import { SmoothScroll } from "@/components/night/smooth-scroll";
import { getCurrentUser } from "@/modules/auth/dal";

/**
 * The public site in the night style: pure black, hairline frame down both edges, a glass header,
 * a vertical tab into Space and weighted smooth scrolling.
 */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="theme-night night-frame flex min-h-dvh flex-col">
      <SmoothScroll />
      <header className="fixed inset-x-0 top-0 z-30 px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="glass mx-auto flex h-14 max-w-[88rem] items-center justify-between border border-border px-3 sm:px-4">
          <Logo />
          <nav aria-label="Account" className="flex items-center gap-1 sm:gap-3">
            <Link href="/about" className="hidden px-2 font-mono text-[12px] tracking-[0.12em] text-muted uppercase transition-colors hover:text-foreground md:inline">
              How it works
            </Link>
            <Link href="/explore" className="hidden px-2 font-mono text-[12px] tracking-[0.12em] text-muted uppercase transition-colors hover:text-foreground md:inline">
              Explore
            </Link>
            <Link href="/space" className="hidden px-2 font-mono text-[12px] tracking-[0.12em] text-muted uppercase transition-colors hover:text-foreground md:inline">
              Space
            </Link>
            <Suspense fallback={<SignedOutLinks />}>
              <HeaderAccount />
            </Suspense>
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1 pt-20">
        <PageTransition>{children}</PageTransition>
      </main>
      <SideTab />
      <Footer />
    </div>
  );
}

async function HeaderAccount() {
  const user = await getCurrentUser();
  if (!user) return <SignedOutLinks />;
  return <BracketLink href="/home">Open Techsoul</BracketLink>;
}

function SignedOutLinks() {
  return (
    <>
      <Link href="/login" className="px-2 font-mono text-[12px] tracking-[0.12em] text-foreground uppercase transition-colors hover:text-accent">
        Log in
      </Link>
      <BracketLink href="/signup">Sign up</BracketLink>
    </>
  );
}

function Footer() {
  const columns = [
    { title: "Platform", links: [["Explore problems", "/explore"], ["Space", "/space"], ["Post a problem", "/problems/new"]] },
    { title: "Learn", links: [["How it works", "/about"], ["Community", "/community"]] },
    { title: "Legal", links: [["Terms", "/terms"], ["Privacy", "/privacy"]] },
  ] as const;
  return (
    <footer className="relative border-t border-border">
      <div className="mx-auto grid max-w-[88rem] gap-12 px-6 py-16 sm:px-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-muted">Where hard technical problems get solved — with clear criteria and evidence.</p>
        </div>
        {columns.map((c) => (
          <div key={c.title} className="flex flex-col gap-3">
            <p className="font-mono text-[11px] tracking-[0.16em] text-subtle uppercase">[{c.title}]</p>
            <ul className="flex flex-col gap-2">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-muted transition-colors hover:text-foreground">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[88rem] flex-wrap items-center justify-between gap-3 px-6 py-5 font-mono text-[11px] tracking-[0.12em] text-subtle uppercase sm:px-10">
          <span>© Techsoul</span>
          <span className="flex items-center gap-2">
            <span aria-hidden className="size-1.5 rounded-full bg-accent shadow-[0_0_8px_var(--color-accent)]" />
            Every problem is a star
          </span>
        </div>
      </div>
    </footer>
  );
}
