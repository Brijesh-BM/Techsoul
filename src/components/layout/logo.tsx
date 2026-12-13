import Link from "next/link";
import { cn } from "@/lib/cn";

/** Wordmark with an orbit mark (a planet and its moon — the Space motif). The moon orbits on hover only. */
export function Logo({ href = "/", className, tone = "dark" }: { href?: string; className?: string; tone?: "dark" | "light" }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2 text-[17px] font-semibold tracking-tight",
        tone === "dark" ? "text-foreground" : "text-white",
        className,
      )}
    >
      <span aria-hidden className="relative flex size-7 items-center justify-center rounded-lg bg-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] ring-1 ring-border-strong">
        <span className="size-2.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#c9f3d3,#527d5b_65%)] shadow-[0_0_10px_rgb(127_191_140/0.7)] transition-transform duration-500 group-hover:scale-125" />
        <span className="absolute inset-1 animate-orbit [animation-duration:5s] [animation-play-state:paused] group-hover:[animation-play-state:running]">
          <span className="absolute top-0 left-1/2 size-[3px] -translate-x-1/2 rounded-full bg-white" />
        </span>
      </span>
      Techsoul
    </Link>
  );
}
