import { AlertCircle, CheckCircle2, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Empty state: explains what this place is for and what to do next (Blueprint C14). */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-border px-6 py-14 text-center",
        className,
      )}
    >
      {Icon && (
        <div className="mb-4 flex size-10 items-center justify-center rounded-md bg-surface text-muted">
          <Icon className="size-5" aria-hidden />
        </div>
      )}
      <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

const alertTones = {
  info: { icon: Info, box: "bg-surface border-border text-foreground", iconColor: "text-muted" },
  success: { icon: CheckCircle2, box: "bg-accent-surface border-accent-border text-foreground", iconColor: "text-success" },
  warning: { icon: TriangleAlert, box: "bg-warning-surface border-warning-border text-foreground", iconColor: "text-warning" },
  error: { icon: AlertCircle, box: "bg-danger-surface border-danger-border text-foreground", iconColor: "text-danger" },
} as const;

/** Inline message for success, information, warnings and errors. */
export function Alert({
  tone = "info",
  title,
  children,
  className,
  ...props
}: Omit<ComponentProps<"div">, "title"> & {
  tone?: keyof typeof alertTones;
  title?: ReactNode;
}) {
  const { icon: Icon, box, iconColor } = alertTones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-md border px-4 py-3 text-sm", box, className)}
      {...props}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", iconColor)} aria-hidden />
      <div className="flex flex-col gap-0.5">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="leading-relaxed text-foreground/80">{children}</div>}
      </div>
    </div>
  );
}

/** Loading placeholder block. Compose several to mirror the real layout. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-surface", className)} {...props} />;
}
