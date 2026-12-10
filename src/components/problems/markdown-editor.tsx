"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { Markdown } from "./markdown";

/** Markdown textarea with Write / Preview tabs (Blueprint D.2: "Markdown editor"). */
export function MarkdownEditor({
  id,
  name,
  defaultValue,
  invalid,
  rows = 10,
  maxLength,
  placeholder,
  describedBy,
}: {
  id: string;
  name: string;
  defaultValue: string;
  invalid?: boolean;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  describedBy?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [mode, setMode] = useState<"write" | "preview">("write");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="flex gap-1" role="group" aria-label="Editor mode">
          {(["write", "preview"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                "rounded-sm px-2.5 py-1 text-[13px] font-medium capitalize transition-colors",
                mode === m ? "bg-surface text-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {m}
            </button>
          ))}
        </div>
        <span className="text-xs text-subtle">Markdown supported: **bold**, `code`, ``` blocks, lists, links</span>
      </div>
      {/* The textarea stays mounted (hidden in preview) so the value is always submitted. */}
      <Textarea
        id={id}
        name={name}
        rows={rows}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        invalid={invalid}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-describedby={describedBy}
        className={cn("font-mono text-[13px] leading-relaxed", mode === "preview" && "hidden")}
      />
      {mode === "preview" && (
        <div className="min-h-40 rounded-md border border-border px-4 py-3">
          {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-sm text-subtle">Nothing to preview yet.</p>}
        </div>
      )}
    </div>
  );
}
