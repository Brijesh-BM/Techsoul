"use client";

import { Search, X } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Input } from "@/components/ui/form";
import { cn } from "@/lib/cn";

export type TechnologyOption = { id: string; name: string; kind: string };

const KIND_LABELS: Record<string, string> = {
  LANGUAGE: "Languages",
  FRAMEWORK: "Frameworks",
  LIBRARY: "Libraries",
  DATABASE: "Databases",
  PLATFORM: "Platforms",
  TOOL: "Tools",
  HARDWARE: "Hardware",
  MODEL: "Models",
  OTHER: "Other",
};
const KIND_ORDER = Object.keys(KIND_LABELS);

/**
 * Searchable multi-select for technologies, grouped by kind (languages, frameworks, tools…).
 * Selected ids are submitted as hidden inputs named `name`.
 */
export function TechnologyPicker({
  name,
  options,
  defaultSelected,
  max,
  error,
  hint = "Languages, frameworks, tools and hardware you work with.",
}: {
  hint?: string;
  name: string;
  options: TechnologyOption[];
  defaultSelected: string[];
  max: number;
  error?: string;
}) {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>(defaultSelected);
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? options.filter((o) => o.name.toLowerCase().includes(q)) : options;
    return KIND_ORDER.map((kind) => ({ kind, items: filtered.filter((o) => o.kind === kind) })).filter(
      (g) => g.items.length > 0,
    );
  }, [options, query]);

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < max ? [...s, id] : s));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <label htmlFor={searchId} className="text-sm font-medium">
          Technologies <span className="font-normal text-muted">({selected.length}/{max})</span>
        </label>
      </div>
      <p className="-mt-1 text-[13px] text-muted">{hint}</p>

      {selected.map((id) => (
        <input key={id} type="hidden" name={name} value={id} />
      ))}

      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected technologies">
          {selected.map((id) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => toggle(id)}
                className="inline-flex items-center gap-1 rounded-sm bg-foreground py-0.5 pr-1.5 pl-2 font-mono text-xs text-background hover:bg-foreground/85"
                aria-label={`Remove ${byId.get(id)?.name ?? "technology"}`}
              >
                {byId.get(id)?.name ?? "Unknown"}
                <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
        <Input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search technologies (e.g. Python, ESP32, Docker)"
          className="pl-9"
          autoComplete="off"
        />
      </div>

      <div className="max-h-72 overflow-y-auto rounded-md border border-border p-3">
        {groups.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            No match for “{query}”. Suggesting new technologies arrives with problem posting.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {groups.map((group) => (
              <div key={group.kind} className="flex flex-col gap-2">
                <p className="text-xs font-medium tracking-wide text-muted uppercase">{KIND_LABELS[group.kind]}</p>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((item) => {
                    const checked = selected.includes(item.id);
                    const disabled = !checked && selected.length >= max;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={checked}
                        disabled={disabled}
                        onClick={() => toggle(item.id)}
                        className={cn(
                          "rounded-sm border px-2 py-0.5 font-mono text-xs transition-colors",
                          checked
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-panel text-foreground/80 hover:border-border-strong",
                          disabled && "cursor-not-allowed opacity-40",
                        )}
                      >
                        {item.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {error && <p className="text-[13px] text-danger" role="alert">{error}</p>}
    </div>
  );
}
