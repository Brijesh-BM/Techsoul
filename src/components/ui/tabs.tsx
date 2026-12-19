"use client";

import { startTransition, useEffect, useId, useRef, useState, ViewTransition, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TabItem = {
  id: string;
  label: ReactNode;
  /** Optional count shown next to the label, e.g. number of solutions. */
  count?: number;
  content: ReactNode;
};

/**
 * Accessible tabs (WAI-ARIA tabs pattern, arrow-key navigation).
 * The Problem Workspace (Overview · Solutions · Discussion · Resources · Activity) uses this.
 */
export function Tabs({
  items,
  defaultTab,
  className,
  label,
  urlParam,
}: {
  items: TabItem[];
  defaultTab?: string;
  className?: string;
  /** If set, the active tab is mirrored into this URL query parameter so it can be linked. */
  urlParam?: string;
  /** Accessible name for the tab list. */
  label: string;
}) {
  const baseId = useId();
  const [active, setActiveState] = useState(defaultTab ?? items[0]?.id);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Follow the URL when it changes (e.g. a link to ?tab=discussion on the same page).
  useEffect(() => {
    if (defaultTab) setActiveState(defaultTab); // eslint-disable-line react-hooks/set-state-in-effect
  }, [defaultTab]);

  function setActive(id: string) {
    // A transition lets the underline glide and the panel crossfade (React <ViewTransition>).
    startTransition(() => setActiveState(id));
    if (urlParam) {
      const url = new URL(window.location.href);
      if (id === items[0]?.id) url.searchParams.delete(urlParam);
      else url.searchParams.set(urlParam, id);
      window.history.replaceState(window.history.state, "", url);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = items.findIndex((item) => item.id === active);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % items.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else return;
    event.preventDefault();
    const nextId = items[next]?.id;
    if (nextId) {
      setActive(nextId);
      tabRefs.current[nextId]?.focus();
    }
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="relative flex gap-1 overflow-x-auto border-b border-border"
      >
        {items.map((item) => {
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[item.id] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(item.id)}
              className={cn(
                "relative -mb-px inline-flex items-center gap-2 px-3 py-3 font-mono text-[12px] tracking-[0.08em] whitespace-nowrap uppercase transition-colors",
                selected ? "font-medium text-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {selected && (
                <ViewTransition name={`tab-indicator-${baseId.replace(/[^a-zA-Z0-9]/g, "")}`} share="indicator" default="none">
                  <span aria-hidden className="absolute inset-x-0 -bottom-px h-[2px] bg-accent" />
                </ViewTransition>
              )}
              {item.label}
              {item.count !== undefined && (
                <span className={cn("border px-1.5 py-px font-mono text-[10.5px] tabular-nums", selected ? "border-accent-border bg-accent-surface text-accent" : "border-border bg-surface text-muted")}>{item.count}</span>
              )}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        // A stable wrapper per panel: content stays mounted (forms keep their state) and the
        // hidden toggle inside the boundary plays a crossfade on change.
        <ViewTransition key={item.id} update="panel" default="none">
          <div
            role="tabpanel"
            id={`${baseId}-panel-${item.id}`}
            aria-labelledby={`${baseId}-tab-${item.id}`}
            hidden={item.id !== active}
            tabIndex={0}
            className="pt-5 focus-visible:outline-none"
          >
            {item.content}
          </div>
        </ViewTransition>
      ))}
    </div>
  );
}
