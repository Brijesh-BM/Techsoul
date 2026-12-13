import Link from "next/link";

/** A vertical tab fixed to the right edge of the public site: the way into Space. */
export function SideTab() {
  return (
    <Link
      href="/space"
      className="group fixed top-1/2 right-0 z-40 hidden -translate-y-1/2 border border-r-0 border-border-strong bg-background/80 px-2.5 py-4 font-mono text-[12px] tracking-[0.2em] text-foreground/80 backdrop-blur transition-colors duration-300 hover:border-accent hover:text-accent sm:block"
    >
      <span className="flex items-center gap-2 [writing-mode:vertical-rl]">
        <span aria-hidden className="size-1.5 rounded-full bg-accent shadow-[0_0_8px_var(--color-accent)]" />
        ENTER SPACE
      </span>
    </Link>
  );
}
