import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const tones = {
  neutral: "bg-surface text-foreground border-border",
  outline: "bg-panel text-muted border-border",
  accent: "bg-accent-surface text-success border-accent-border",
  dark: "bg-foreground text-background border-foreground",
  warning: "bg-warning-surface text-warning border-warning-border",
  danger: "bg-danger-surface text-danger border-danger-border",
} as const;

export type BadgeTone = keyof typeof tones;

/** Small label for metadata (difficulty, "Early access", counts…). */
export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-xs leading-4 font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

/**
 * Technology / topic tag. Every tag looks the same — v1 §21.6:
 * "Avoid giving every category and tag a different bright color."
 */
export function Tag({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm bg-surface px-2 py-0.5 font-mono text-xs text-foreground/80",
        className,
      )}
      {...props}
    />
  );
}
