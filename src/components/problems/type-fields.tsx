"use client";

import { useState } from "react";
import { TechnologyPicker, type TechnologyOption } from "@/components/profile/technology-picker";
import { TaxonomyIcon } from "@/components/ui/taxonomy-icon";
import { cn } from "@/lib/cn";
import { LIMITS } from "@/modules/problems/constants";
import { useFieldError } from "./form-context";

export type CategoryOption = { id: string; slug: string; name: string; description: string; icon: string | null; suggestedDomainSlug: string | null };
export type DomainOption = { id: string; slug: string; name: string; icon: string | null; launchStatus: string };

/**
 * Step 1 (Blueprint D.2): problem type (12 cards), primary domain (suggested from the type,
 * changeable) and technology tags. A type and a domain are independent (v1 §6.1).
 */
export function TypeFields({
  categories,
  domains,
  technologies,
  defaults,
}: {
  categories: CategoryOption[];
  domains: DomainOption[];
  technologies: TechnologyOption[];
  defaults: { categoryId: string; domainId: string; technologyIds: string[] };
}) {
  const [categoryId, setCategoryId] = useState(defaults.categoryId);
  const [domainId, setDomainId] = useState(defaults.domainId);
  const [domainTouched, setDomainTouched] = useState(Boolean(defaults.domainId));
  const categoryError = useFieldError("categoryId");
  const domainError = useFieldError("domainId");
  const techError = useFieldError("technologyIds");

  const chooseCategory = (category: CategoryOption) => {
    setCategoryId(category.id);
    if (!domainTouched && category.suggestedDomainSlug) {
      const suggested = domains.find((d) => d.slug === category.suggestedDomainSlug);
      if (suggested) setDomainId(suggested.id);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">
          What kind of problem is it?<span className="ml-0.5 text-muted" aria-hidden>*</span>
        </legend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <label
              key={c.id}
              className={cn(
                "flex cursor-pointer gap-3 rounded-md border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/10",
                categoryId === c.id ? "border-foreground bg-surface" : "border-border hover:border-border-strong",
              )}
            >
              <input
                type="radio"
                name="categoryId"
                value={c.id}
                checked={categoryId === c.id}
                onChange={() => chooseCategory(c)}
                className="sr-only"
              />
              <TaxonomyIcon name={c.icon} className="mt-0.5 size-4 shrink-0 text-muted" />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{c.name}</span>
                <span className="text-[13px] leading-snug text-muted">{c.description}</span>
              </span>
            </label>
          ))}
        </div>
        {categoryError && <p className="text-[13px] text-danger" role="alert">{categoryError}</p>}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">
          Primary domain<span className="ml-0.5 text-muted" aria-hidden>*</span>
        </legend>
        <p className="-mt-1 text-[13px] text-muted">
          Where the problem lives. A bug can be in AI, backend or hardware — pick the closest area. It decides the
          domain-specific questions in step 3.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {domains.map((d) => (
            <label
              key={d.id}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/10",
                domainId === d.id ? "border-foreground bg-surface" : "border-border hover:border-border-strong",
              )}
            >
              <input
                type="radio"
                name="domainId"
                value={d.id}
                checked={domainId === d.id}
                onChange={() => {
                  setDomainId(d.id);
                  setDomainTouched(true);
                }}
                className="sr-only"
              />
              <TaxonomyIcon name={d.icon} className="size-4 shrink-0 text-muted" />
              <span className="flex-1">{d.name}</span>
              {d.launchStatus === "EARLY_ACCESS" && <span className="text-xs text-subtle">Early access</span>}
            </label>
          ))}
        </div>
        {domainError && <p className="text-[13px] text-danger" role="alert">{domainError}</p>}
      </fieldset>

      <TechnologyPicker
        name="technologyIds"
        options={technologies}
        defaultSelected={defaults.technologyIds}
        max={LIMITS.technologies.max}
        error={techError}
        hint="Languages, frameworks, tools and hardware the problem involves."
      />
    </div>
  );
}
