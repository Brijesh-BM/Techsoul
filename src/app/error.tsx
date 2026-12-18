"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Route-level error boundary: friendly message, retry, no internal details shown to users. */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  return (
    <div role="alert" className="mx-auto flex max-w-content flex-col gap-6 px-6 py-20 sm:px-10">
      <p className="flex items-center gap-2.5 font-mono text-[13px] tracking-[0.08em] text-danger">
        <span aria-hidden className="size-1.5 rounded-full bg-danger" />
        [SOMETHING WENT WRONG]
      </p>
      <h1 className="max-w-2xl text-4xl leading-none font-medium tracking-[-0.045em] sm:text-5xl">This page couldn’t load.</h1>
      <p className="max-w-xl text-[15px] leading-relaxed text-muted">
        Try again. If it keeps happening,{" "}
        <Link href="/contact?topic=report" className="text-foreground underline underline-offset-4">
          let us know
        </Link>
        {digest ? " and include the reference below." : "."}
      </p>
      {digest && <p className="font-mono text-[12px] text-muted">REFERENCE: {digest}</p>}
      <div>
        <Button variant="secondary" onClick={() => retry()}>
          <RotateCcw aria-hidden />
          Try again
        </Button>
      </div>
    </div>
  );
}
