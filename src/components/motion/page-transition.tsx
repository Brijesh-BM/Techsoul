import { ViewTransition, type ReactNode } from "react";

/** Animates route content in and out (React <ViewTransition>, native View Transitions API). */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {children}
    </ViewTransition>
  );
}
