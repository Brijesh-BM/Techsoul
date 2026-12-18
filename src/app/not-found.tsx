import Link from "next/link";
import { BracketLink } from "@/components/night/bracket-link";

/** 404: an empty patch of sky, with the ways back. */
export default function NotFound() {
  return (
    <main id="main" className="night-frame relative isolate flex min-h-dvh flex-col justify-center overflow-hidden px-6 sm:px-10">
      <svg aria-hidden viewBox="0 0 400 400" className="absolute top-1/2 right-[-10%] -z-10 w-[min(70vw,40rem)] -translate-y-1/2 text-border-strong">
        <circle cx="200" cy="200" r="150" fill="none" stroke="currentColor" strokeDasharray="2 6" />
        <ellipse cx="200" cy="200" rx="190" ry="70" fill="none" stroke="currentColor" transform="rotate(-18 200 200)" />
        <circle cx="200" cy="200" r="22" fill="none" stroke="currentColor" strokeDasharray="3 4" />
      </svg>
      <div className="mx-auto flex w-full max-w-content flex-col gap-8">
        <p className="flex items-center gap-2.5 font-mono text-[13px] tracking-[0.08em] uppercase">
          <span aria-hidden className="size-1.5 rounded-full bg-accent" />
          [404 · Page not found]
        </p>
        <h1 className="max-w-3xl text-5xl leading-[0.98] font-medium tracking-[-0.05em] sm:text-7xl">This page isn’t on the map.</h1>
        <p className="max-w-xl text-lg leading-snug text-muted">
          It doesn’t exist, it moved, or you don’t have access to it. If you followed a link to a problem, it may still be in review.
        </p>
        <div className="flex flex-wrap gap-3">
          <BracketLink href="/" tone="solid">
            Back to Techsoul
          </BracketLink>
          <BracketLink href="/explore">Explore problems</BracketLink>
        </div>
        <p className="font-mono text-[12px] tracking-[0.08em] text-muted uppercase">
          Something should be here?{" "}
          <Link href="/contact?topic=report" className="text-foreground underline underline-offset-4 hover:text-accent">
            Tell us
          </Link>
        </p>
      </div>
    </main>
  );
}
