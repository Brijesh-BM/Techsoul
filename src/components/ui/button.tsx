import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./spinner";

/**
 * v1 §21.5 — primary: dark background, white text; secondary: white with subtle border;
 * accent (green): sparingly, for positive/success actions only.
 */
const variants = {
  primary:
    "btn-primary btn-sheen bg-[linear-gradient(180deg,#2a2a2a,#111)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_6px_16px_-8px_rgb(17_17_17/0.6)] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_10px_24px_-10px_rgb(17_17_17/0.7)] disabled:opacity-40 border border-transparent",
  secondary:
    "bg-panel text-foreground border border-border hover:bg-surface hover:border-border-strong disabled:text-subtle",
  ghost: "bg-transparent text-foreground border border-transparent hover:bg-surface disabled:text-subtle",
  accent:
    "btn-sheen bg-accent text-white border border-transparent shadow-[0_8px_20px_-10px_rgb(82_125_91/0.8)] hover:bg-accent-hover disabled:bg-accent/40",
  danger:
    "bg-panel text-danger border border-danger-border hover:bg-danger-surface disabled:text-danger/50",
} as const;

const sizes = {
  sm: "h-8 px-3 text-sm gap-1.5",
  md: "h-9 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-[15px] gap-2",
  icon: "h-9 w-9 p-0",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-md font-medium whitespace-nowrap",
    "transition-[color,background-color,border-color,box-shadow,transform] duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 [&_svg]:size-4 [&_svg]:shrink-0",
    variants[variant],
    sizes[size],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner, disables the button and sets aria-busy. */
  loading?: boolean;
};

export function Button({
  variant,
  size,
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/** A link that looks like a button. Use for navigation; use <Button> for actions. */
export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses({ variant, size, className })} {...props} />;
}
