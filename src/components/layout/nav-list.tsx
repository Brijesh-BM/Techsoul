import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import { isNavItemActive, mainNav } from "@/config/navigation";
import { cn } from "@/lib/cn";

/**
 * The main navigation list. Pure (no hooks) so it can render on the server as a
 * Suspense fallback (no active item) and on the client with the active item highlighted.
 * With `morph`, the active pill glides between items on navigation (shared-element transition);
 * only one list on the page may use it.
 */
export function NavList({
  pathname,
  onNavigate,
  badges,
  morph = false,
}: {
  pathname?: string;
  onNavigate?: () => void;
  /** Extra content per href, e.g. the unread-notification count. */
  badges?: Record<string, ReactNode>;
  morph?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-0.5">
      {mainNav.map((item) => {
        const active = pathname ? isNavItemActive(pathname, item.href) : false;
        const Icon = item.icon;
        const pill = <span aria-hidden className="absolute inset-0 -z-10 rounded-md bg-panel shadow-sm ring-1 ring-border" />;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative isolate flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors duration-300",
                active ? "font-medium text-foreground" : "text-muted hover:bg-foreground/[0.04] hover:text-foreground",
              )}
            >
              {active && (morph ? <ViewTransition name="nav-indicator" share="indicator" default="none">{pill}</ViewTransition> : pill)}
              <Icon
                className={cn("size-4 transition-transform duration-300 group-hover:scale-110", active ? "text-accent" : "text-subtle")}
                aria-hidden
              />
              <span className="flex-1">{item.label}</span>
              {badges?.[item.href]}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
