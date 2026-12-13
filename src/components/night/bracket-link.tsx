import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The night-style call to action: a bordered mono label cell joined to a bordered arrow cell. */
export function BracketLink({ href, children, className, tone = "line" }: { href: string; children: ReactNode; className?: string; tone?: "line" | "solid" }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-stretch font-mono text-[13px] tracking-[0.08em] uppercase",
        tone === "solid" ? "text-background" : "text-foreground",
        className,
      )}
    >
      <span
        className={cn(
          "flex items-center border px-4 py-2.5 transition-colors duration-300",
          tone === "solid" ? "border-foreground bg-foreground group-hover:bg-accent group-hover:border-accent" : "border-border-strong bg-background/60 group-hover:border-foreground/60",
        )}
      >
        {children}
      </span>
      <span
        className={cn(
          "flex items-center border border-l-0 px-3 transition-colors duration-300",
          tone === "solid" ? "border-foreground bg-foreground group-hover:bg-accent group-hover:border-accent" : "border-border-strong bg-background/60 group-hover:border-foreground/60",
        )}
      >
        <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
      </span>
    </Link>
  );
}
