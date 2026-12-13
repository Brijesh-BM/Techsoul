import { Logo } from "@/components/layout/logo";
import { PageTransition } from "@/components/motion/page-transition";
import { MiniStarfield } from "@/components/space/mini-starfield";

/** Authentication and onboarding: the form beside a living night-sky panel (desktop). */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative flex flex-col bg-surface">
        <div aria-hidden className="app-backdrop" />
        <header className="flex h-16 items-center px-4 sm:px-6">
          <Logo />
        </header>
        <main id="main" className="flex flex-1 justify-center px-4 pt-6 pb-16 sm:pt-12">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <aside aria-hidden className="relative hidden overflow-hidden bg-space lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_30%_30%,rgb(82_125_91/0.35),transparent_70%),radial-gradient(50%_40%_at_80%_80%,rgb(63_143_166/0.25),transparent_70%)]" />
        <MiniStarfield />
        <div className="absolute inset-x-12 bottom-14 flex flex-col gap-5 text-white">
          <span className="relative flex size-14 items-center justify-center animate-float">
            <span className="absolute size-14 rounded-full border border-white/20 animate-pulse-ring" />
            <span className="size-6 rounded-full bg-[radial-gradient(circle_at_35%_30%,#c9f3d3,#527d5b_60%,#1d3324)] shadow-[0_0_30px_rgb(127_191_140/0.8)]" />
          </span>
          <p className="max-w-md text-3xl leading-tight font-semibold tracking-tight text-balance">
            Every hard problem is a star. Somewhere, someone knows how to reach it.
          </p>
          <p className="max-w-md text-sm leading-relaxed text-white/60">
            Post problems with clear acceptance criteria. Solve others’ and build a portfolio of accepted work.
          </p>
        </div>
      </aside>
    </div>
  );
}
