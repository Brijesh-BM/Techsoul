"use client";

import { usePathname } from "next/navigation";
import { NavList } from "./nav-list";

/** Highlights the current section. Rendered inside <Suspense> (required with Cache Components). */
export function SidebarNav() {
  const pathname = usePathname();
  return <NavList pathname={pathname} />;
}
