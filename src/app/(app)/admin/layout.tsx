import Link from "next/link";
import type { ReactNode } from "react";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/moderation", label: "First-problem queue" },
  { href: "/admin/problems", label: "Problems" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/taxonomy", label: "Taxonomy" },
  { href: "/admin/audit", label: "Moderation history" },
];

/** Administration area (v1 §17, §22 admin pages). Access is checked in every page. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Administration" className="flex flex-wrap gap-1 border-b border-border pb-3">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="rounded-sm px-2.5 py-1 text-[13px] font-medium text-muted hover:bg-surface hover:text-foreground">
            {l.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
