import { cn } from "@/lib/cn";

const sizes = { sm: "size-3.5 border-[1.5px]", md: "size-5 border-2", lg: "size-7 border-2" } as const;

export function Spinner({
  size = "md",
  className,
  label,
}: {
  size?: keyof typeof sizes;
  className?: string;
  /** If set, the spinner is announced to screen readers with this text. */
  label?: string;
}) {
  return (
    <span
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        "inline-block animate-spin rounded-full border-current border-r-transparent",
        sizes[size],
        className,
      )}
    />
  );
}
