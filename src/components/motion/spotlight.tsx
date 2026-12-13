"use client";

import type { ComponentProps, PointerEvent } from "react";
import { cn } from "@/lib/cn";

/** A surface with a soft light that follows the cursor and a gentle lift on hover. */
export function Spotlight({ className, onPointerMove, ...props }: ComponentProps<"div">) {
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
    onPointerMove?.(e);
  };
  return <div onPointerMove={move} className={cn("spotlight", className)} {...props} />;
}
