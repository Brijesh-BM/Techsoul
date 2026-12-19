import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import { isNavItemActive, mainNav } from "@/config/navigation";
import { cn } from "@/lib/cn";

const NAV_GROUPS = [
  { label: "Workspace", hrefs: ["/home", "/explore", "/my-problems", "/my-solutions"] },
  { label: "Discovery", hrefs: ["/bookmarks", "/community"] },
  { label: "Account", hrefs: ["/notifications", "/profile"] },
] as const;

/**
 * The main navigation list. Pure (no hooks) so it can render on the server as a
 * Suspense fallback (no active item) and on the client with the active item highlighted.
 * With `morph`, the active indicator glides between items on navigation (shared-element transition);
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
    <div className="flex flex-col gap-3.5">
      {NAV_GROUPS.map((group, groupIndex) => {
        const items = group.hrefs
          .map((href) => mainNav.find((m) => m.href === href))
          .filter((item): item is (typeof mainNav)[number] => Boolean(item));
        return (
          <div
            key={group.label}
            className={cn("flex flex-col gap-0.5", groupIndex > 0 && "border-t border-border pt-3")}
          >
            <p className="px-3 pb-1 font-mono text-[10px] tracking-[0.16em] text-subtle uppercase">
              [{group.label}]
            </p>
            <ul className="flex flex-col gap-0.5">
              {items.map((item) => {
                const active = pathname ? isNavItemActive(pathname, item.href) : false;
                const Icon = item.icon;
                const indicator = (
                  <span
                    aria-hidden
                    className="absolute inset-0 -z-10 border border-border bg-surface before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:bg-accent"
                  />
                );
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative isolate flex items-center gap-3 px-3 py-1.5 text-sm transition-colors duration-200 before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:origin-center before:scale-y-0 before:bg-accent/60 before:transition-transform before:duration-200",
                        active
                          ? "font-medium text-foreground"
                          : "text-muted hover:bg-surface/80 hover:text-foreground hover:before:scale-y-100",
                      )}
                    >
                      {active && (morph ? <ViewTransition name="nav-indicator" share="indicator" default="none">{indicator}</ViewTransition> : indicator)}
                      <Icon
                        className={cn(
                          "size-4 transition-transform duration-200 group-hover:translate-x-0.5",
                          active ? "text-accent" : "text-subtle group-hover:text-foreground",
                        )}
                        aria-hidden
                      />
                      <span className="flex-1 truncate transition-transform duration-200 group-hover:translate-x-0.5">{item.label}</span>
                      {badges?.[item.href]}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
