"use client";

import { FormMessage } from "@/components/forms/form-message";
import { TechnologyPicker, type TechnologyOption } from "@/components/profile/technology-picker";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { updateLiveProblemAction } from "@/modules/problems/actions";
import { LIMITS } from "@/modules/problems/constants";
import type { TemplateField } from "@/modules/problems/template-fields";
import { DescribeFields, type DescribeDefaults } from "./describe-fields";
import { DetailsFields } from "./details-fields";
import { ProblemFormErrors } from "./form-context";
import { OutcomeFields, type OutcomeDefaults } from "./outcome-fields";
import { useManualSubmit } from "./step-form";

/**
 * Editing a public problem (v1 §6.5, Blueprint E.3): every section on one page, and a required
 * change summary. Saving creates a new requirement revision visible in the problem's history.
 * Type and domain are fixed after publishing.
 */
export function LiveEditForm({
  problemId,
  domainName,
  technologies,
  technologyIds,
  describe,
  templateFields,
  templateValues,
  needsAuthorization,
  authorization,
  outcome,
  trustLevel,
}: {
  problemId: string;
  domainName: string;
  technologies: TechnologyOption[];
  technologyIds: string[];
  describe: DescribeDefaults;
  templateFields: TemplateField[];
  templateValues: Record<string, unknown>;
  needsAuthorization: boolean;
  authorization: { statement: string | null; confirmed: boolean };
  outcome: OutcomeDefaults;
  trustLevel: number;
}) {
  const { state, pending, onSubmit } = useManualSubmit(updateLiveProblemAction);
  const errors = state.fieldErrors ?? {};

  return (
    <ProblemFormErrors.Provider value={errors}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-10">
        <input type="hidden" name="problemId" value={problemId} />
        <FormMessage state={state} />

        <EditSection title="Technologies">
          <TechnologyPicker
            name="technologyIds"
            options={technologies}
            defaultSelected={technologyIds}
            max={LIMITS.technologies.max}
            error={errors.technologyIds}
            hint="Languages, frameworks, tools and hardware the problem involves."
          />
        </EditSection>
        <EditSection title="Description">
          <DescribeFields problemId={problemId} defaults={describe} />
        </EditSection>
        <EditSection title={`${domainName} details`}>
          <DetailsFields domainName={domainName} fields={templateFields} values={templateValues} needsAuthorization={needsAuthorization} authorization={authorization} />
        </EditSection>
        <EditSection title="Outcome and criteria">
          <OutcomeFields defaults={outcome} trustLevel={trustLevel} />
        </EditSection>

        <section className="flex flex-col gap-4 border-t border-border pt-8">
          <Field
            label="What changed?"
            htmlFor="changeSummary"
            required
            error={errors.changeSummary}
            hint="Shown in the problem’s history so solvers know the requirements moved, e.g. “Raised the target to 85% and added the test set”."
          >
            <Input id="changeSummary" name="changeSummary" maxLength={LIMITS.changeSummary.max} invalid={!!errors.changeSummary} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={pending}>Save changes</Button>
            <ButtonLink href={`/problems/${problemId}`} variant="ghost">Cancel</ButtonLink>
          </div>
        </section>
      </form>
    </ProblemFormErrors.Provider>
  );
}

function EditSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t border-border pt-8 first-of-type:border-t-0 first-of-type:pt-0">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}
