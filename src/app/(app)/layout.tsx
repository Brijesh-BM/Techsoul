import { AppShell } from "@/components/layout/app-shell";

/** Authenticated area. Route protection is added in Phase 1 (proxy + session checks). */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
