"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * "Good morning / afternoon / evening" in the visitor's own time zone. The server can't know it,
 * so it renders the neutral "Welcome back" and the client swaps in the time of day.
 */
export function DayGreeting({ name, welcome }: { name: string; welcome: boolean }) {
  const part = useSyncExternalStore(
    subscribe,
    () => {
      const h = new Date().getHours();
      return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    },
    () => null,
  );
  if (welcome) return <>Welcome to Techsoul, {name}</>;
  return <>{part ?? "Welcome back"}, {name}</>;
}
