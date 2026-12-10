import Link from "next/link";
import { cn } from "@/lib/cn";

/** Wordmark placeholder until a brand identity exists (Blueprint F.3). */
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2 text-[17px] font-semibold tracking-tight text-foreground", className)}
    >
      <span aria-hidden className="flex size-6 items-center justify-center rounded-md bg-foreground">
        <span className="size-2 rounded-full bg-accent" />
      </span>
      Techsoul
    </Link>
  );
}
