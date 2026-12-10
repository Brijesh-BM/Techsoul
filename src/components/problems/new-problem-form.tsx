"use client";

import { ArrowRight } from "lucide-react";
import { FormMessage } from "@/components/forms/form-message";
import type { TechnologyOption } from "@/components/profile/technology-picker";
import { Button } from "@/components/ui/button";
import { createProblemDraftAction } from "@/modules/problems/actions";
import { ProblemFormErrors } from "./form-context";
import { useManualSubmit } from "./step-form";
import { TypeFields, type CategoryOption, type DomainOption } from "./type-fields";

/** Step 1 for a new problem; continuing creates the draft (autosaved from step 2 on). */
export function NewProblemForm({
  categories,
  domains,
  technologies,
}: {
  categories: CategoryOption[];
  domains: DomainOption[];
  technologies: TechnologyOption[];
}) {
  const { state, pending, onSubmit } = useManualSubmit(createProblemDraftAction);
  return (
    <ProblemFormErrors.Provider value={state.fieldErrors ?? {}}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
        <FormMessage state={state} />
        <TypeFields categories={categories} domains={domains} technologies={technologies} defaults={{ categoryId: "", domainId: "", technologyIds: [] }} />
        <div className="flex justify-end border-t border-border pt-5">
          <Button type="submit" loading={pending}>
            Continue <ArrowRight aria-hidden />
          </Button>
        </div>
      </form>
    </ProblemFormErrors.Provider>
  );
}
