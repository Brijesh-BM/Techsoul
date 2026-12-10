"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/states";

/** Route-level error boundary: friendly message, retry, no internal details shown to users. */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  return (
    <div className="mx-auto flex max-w-prose flex-col gap-4 px-4 py-16">
      <Alert tone="error" title="Something went wrong">
        The page could not be loaded. Try again — if it keeps happening, please let us know.
        {digest && <span className="mt-1 block font-mono text-xs text-muted">Reference: {digest}</span>}
      </Alert>
      <div>
        <Button variant="secondary" onClick={() => retry()}>
          <RotateCcw aria-hidden />
          Try again
        </Button>
      </div>
    </div>
  );
}
