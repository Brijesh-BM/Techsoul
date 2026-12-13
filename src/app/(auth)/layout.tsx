import { Logo } from "@/components/layout/logo";
import { PageTransition } from "@/components/motion/page-transition";
import { Eyebrow } from "@/components/night/eyebrow";
import { MiniStarfield } from "@/components/space/mini-starfield";

/** Authentication and onboarding, in the night style: the form beside a night-sky panel (desktop). */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="night-frame grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative flex flex-col">
        <header className="flex h-16 items-center px-6 sm:px-10">
          <Logo />
        </header>
        <main id="main" className="flex flex-1 justify-center px-4 pt-6 pb-16 sm:pt-12">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <aside aria-hidden className="theme-night relative hidden overflow-hidden border-l border-border bg-background lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_35%_30%,rgb(82_125_91/0.28),transparent_70%)]" />
        <MiniStarfield />
        {/* An orbit diagram, drawn in hairlines. */}
        <svg viewBox="0 0 400 400" className="absolute top-[12%] left-1/2 w-[min(70%,26rem)] -translate-x-1/2 text-white/25">
          <circle cx="200" cy="200" r="150" fill="none" stroke="currentColor" />
          <ellipse cx="200" cy="200" rx="190" ry="70" fill="none" stroke="currentColor" transform="rotate(-18 200 200)" />
          <ellipse cx="200" cy="200" rx="120" ry="40" fill="none" stroke="currentColor" transform="rotate(28 200 200)" />
          <circle cx="200" cy="200" r="22" fill="url(#planet)" />
          <circle cx="361" cy="146" r="4" fill="#7fbf8c" />
          <circle cx="110" cy="250" r="3" fill="#fff" />
          <defs>
            <radialGradient id="planet" cx="35%" cy="30%">
              <stop offset="0" stopColor="#c9f3d3" />
              <stop offset="0.6" stopColor="#527d5b" />
              <stop offset="1" stopColor="#1d3324" />
            </radialGradient>
          </defs>
        </svg>
        <div className="absolute inset-x-12 bottom-14 flex flex-col gap-5 text-white">
          <Eyebrow>Techsoul</Eyebrow>
          <p className="max-w-md text-4xl leading-[1.05] font-medium tracking-[-0.04em] text-balance">
            Every hard problem is a star. Somewhere, someone knows how to reach it.
          </p>
          <p className="max-w-md text-sm leading-relaxed text-white/55">
            Post problems with clear acceptance criteria. Solve others’ and build a portfolio of accepted work.
          </p>
        </div>
      </aside>
    </div>
  );
}
