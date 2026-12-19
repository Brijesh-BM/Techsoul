"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form";
import { Spinner } from "@/components/ui/spinner";
import { DIFFICULTY_LABELS, EFFORT_LABELS, HELP_LEVELS } from "@/modules/problems/constants";
import { activeFilterCount, POSTED_FILTERS, SORTS, STATUS_FILTERS, type ExploreQuery } from "@/modules/discovery/params";

type Option = { slug: string; name: string };
type TechOption = Option & { kind: string };

const KIND_LABELS: Record<string, string> = {
  LANGUAGE: "Languages", FRAMEWORK: "Frameworks", LIBRARY: "Libraries", DATABASE: "Databases",
  PLATFORM: "Platforms", TOOL: "Tools", HARDWARE: "Hardware", MODEL: "Models", OTHER: "Other",
};

/**
 * Search, sort and filters for Explore (v1 §7.2–7.4). A plain GET form, so it works without
 * JavaScript; with JavaScript it navigates client-side, drops empty parameters and applies
 * dropdown changes immediately.
 */
export function ExploreControls({
  query,
  domains,
  categories,
  technologies,
}: {
  query: ExploreQuery;
  domains: Option[];
  categories: Option[];
  technologies: TechOption[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const filtering = activeFilterCount(query) > 0;

  // Filters start open on wide screens; on phones they start collapsed unless some are active.
  useEffect(() => {
    if (detailsRef.current && !filtering && window.matchMedia("(max-width: 1023px)").matches) detailsRef.current.open = false;
  }, [filtering]);

  const navigate = (form: HTMLFormElement) => {
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form)) {
      if (typeof value === "string" && value.trim() !== "") params.set(key, value.trim());
    }
    // Defaults are implied; keep URLs short.
    if (params.get("status") === "open") params.delete("status");
    // A new search term with the previous *default* sort switches to the new default
    // (e.g. "Newest" → "Best match" when starting to search). An explicit choice stays.
    const previousDefault = query.q ? "relevance" : "newest";
    if ((params.get("q") ?? "") !== query.q && (params.get("sort") ?? previousDefault) === previousDefault) params.delete("sort");
    const sort = params.get("sort");
    if (sort === (params.get("q") ? "relevance" : "newest") || (sort === "relevance" && !params.get("q"))) params.delete("sort");
    const s = params.toString();
    startTransition(() => router.push(s ? `/explore?${s}` : "/explore", { scroll: false }));
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    navigate(e.currentTarget);
  };
  const autoSubmit = () => formRef.current && navigate(formRef.current);

  const groups = Object.entries(KIND_LABELS)
    .map(([kind, label]) => ({ label, items: technologies.filter((t) => t.kind === kind) }))
    .filter((g) => g.items.length);

  return (
    <form ref={formRef} action="/explore" method="get" onSubmit={onSubmit} role="search" className="flex flex-col gap-4">
      {/* The one-click filters are links outside this form; keep them when it submits. */}
      {(["materials", "promise", "mine"] as const).map((key) => query[key] && <input key={key} type="hidden" name={key} value="1" />)}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
          <Input
            name="q"
            type="search"
            defaultValue={query.q}
            key={query.q}
            placeholder="Search problems, technologies, domains…"
            aria-label="Search problems"
            className="pl-9"
            maxLength={120}
          />
        </div>
        <div className="flex gap-2">
          <Select name="sort" defaultValue={query.sort} key={`sort-${query.sort}`} aria-label="Sort by" onChange={autoSubmit} className="w-auto min-w-44">
            {Object.entries(SORTS)
              .filter(([value]) => value !== "relevance" || query.q)
              .map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
          </Select>
          <Button type="submit" variant="primary">
            {pending ? <Spinner size="sm" label="Searching" /> : "Search"}
          </Button>
        </div>
      </div>

      <details ref={detailsRef} className="group rounded-lg border border-border" open>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal className="size-4 text-muted" aria-hidden /> Filters
          {filtering && <span className="rounded-sm bg-foreground px-1.5 text-xs text-background">{activeFilterCount(query)}</span>}
        </summary>
        <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-2 lg:grid-cols-4">
          <FilterSelect label="Domain" name="domain" value={query.domain} onChange={autoSubmit}>
            {domains.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
          </FilterSelect>
          <FilterSelect label="Problem type" name="type" value={query.type} onChange={autoSubmit}>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </FilterSelect>
          <FilterSelect label="Technology" name="tech" value={query.tech} onChange={autoSubmit}>
            {groups.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.items.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
              </optgroup>
            ))}
          </FilterSelect>
          <FilterSelect label="Status" name="status" value={query.status} onChange={autoSubmit} noAny>
            {Object.entries(STATUS_FILTERS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </FilterSelect>
          <FilterSelect label="Difficulty" name="difficulty" value={query.difficulty} onChange={autoSubmit}>
            {Object.entries(DIFFICULTY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </FilterSelect>
          <FilterSelect label="Effort" name="effort" value={query.effort} onChange={autoSubmit}>
            {Object.entries(EFFORT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </FilterSelect>
          <FilterSelect label="Help needed" name="help" value={query.help} onChange={autoSubmit}>
            {Object.entries(HELP_LEVELS).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}
          </FilterSelect>
          <FilterSelect label="Posted" name="posted" value={query.posted} onChange={autoSubmit} anyLabel="Any time">
            {Object.entries(POSTED_FILTERS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </FilterSelect>
        </div>
      </details>
    </form>
  );
}

function FilterSelect({
  label,
  name,
  value,
  onChange,
  children,
  noAny,
  anyLabel = "Any",
}: {
  label: string;
  name: string;
  value: string | null;
  onChange: () => void;
  children: React.ReactNode;
  noAny?: boolean;
  anyLabel?: string;
}) {
  const id = `filter-${name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {/* key: reset the control when the URL changes (e.g. "Clear filters"). */}
      <Select id={id} name={name} defaultValue={value ?? ""} key={`${name}-${value ?? ""}`} onChange={onChange}>
        {!noAny && <option value="">{anyLabel}</option>}
        {children}
      </Select>
    </div>
  );
}
