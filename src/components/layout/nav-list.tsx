import Link from "next/link";
import { isNavItemActive, mainNav } from "@/config/navigation";
import { cn } from "@/lib/cn";

/**
 * The main navigation list. Pure (no hooks) so it can render on the server as a
 * Suspense fallback (no active item) and on the client with the active item highlighted.
 */
export function NavList({ pathname, onNavigate }: { pathname?: string; onNavigate?: () => void }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {mainNav.map((item) => {
        const active = pathname ? isNavItemActive(pathname, item.href) : false;
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-surface font-medium text-foreground"
                  : "text-muted hover:bg-surface hover:text-foreground",
              )}
            >
              <Icon className={cn("size-4", active ? "text-foreground" : "text-subtle")} aria-hidden />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
