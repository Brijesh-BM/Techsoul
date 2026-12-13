"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NavList } from "./nav-list";

/** Highlights the current section. Rendered inside <Suspense> (required with Cache Components). */
export function SidebarNav({ badges }: { badges?: Record<string, ReactNode> }) {
  const pathname = usePathname();
  return <NavList pathname={pathname} badges={badges} morph />;
}
