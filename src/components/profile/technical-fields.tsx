import { Field, Textarea } from "@/components/ui/form";
import {
  MAX_EXPERTISE_DOMAINS,
  MAX_INTEREST_DOMAINS,
  MAX_SKILLS,
  MAX_TECHNOLOGIES,
} from "@/modules/profiles/schemas";
import { DomainPicker, type DomainOption } from "./domain-picker";
import { TechnologyPicker, type TechnologyOption } from "./technology-picker";

export type TechnicalDefaults = {
  expertiseDomainIds: string[];
  interestDomainIds: string[];
  technologyIds: string[];
  skills: string[];
};

/** The technical-profile fields, shared by onboarding and profile editing. */
export function TechnicalFields({
  domains,
  technologies,
  defaults,
  errors = {},
}: {
  domains: DomainOption[];
  technologies: TechnologyOption[];
  defaults: TechnicalDefaults;
  errors?: Record<string, string>;
}) {
  return (
    <div className="flex flex-col gap-7">
      <DomainPicker
        name="expertiseDomainIds"
        legend="Technical domains you work in"
        options={domains}
        defaultSelected={defaults.expertiseDomainIds}
        max={MAX_EXPERTISE_DOMAINS}
        error={errors.expertiseDomainIds}
      />
      <TechnologyPicker
        name="technologyIds"
        options={technologies}
        defaultSelected={defaults.technologyIds}
        max={MAX_TECHNOLOGIES}
        error={errors.technologyIds}
      />
      <Field
        label="Other skills"
        htmlFor="skills"
        hint={`Comma-separated, up to ${MAX_SKILLS}. For example: computer vision, debugging, API design.`}
        error={errors.skills}
      >
        <Textarea id="skills" name="skills" rows={2} className="min-h-16" defaultValue={defaults.skills.join(", ")} />
      </Field>
      <DomainPicker
        name="interestDomainIds"
        legend="Areas of interest"
        hint="Domains you'd like to see problems from — used for recommendations later."
        options={domains}
        defaultSelected={defaults.interestDomainIds}
        max={MAX_INTEREST_DOMAINS}
        error={errors.interestDomainIds}
      />
    </div>
  );
}
