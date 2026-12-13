"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useActionState, useState } from "react";
import { FormMessage, initialFormState } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { completeOnboardingAction, skipOnboardingAction } from "@/modules/profiles/actions";
import type { DomainOption } from "./domain-picker";
import { TechnicalFields } from "./technical-fields";
import type { TechnologyOption } from "./technology-picker";

const STEPS = ["Your skills", "How Techsoul works", "Get started"] as const;

const FLOW = [
  { title: "Post", text: "Describe a real problem: context, resources and measurable acceptance criteria." },
  { title: "Work", text: "People declare they're working on it, ask questions and use their own tools." },
  { title: "Submit", text: "A solution is a package — explanation, code, models, designs and evidence." },
  { title: "Review", text: "The creator checks each solution against the criteria and can request changes." },
  { title: "Resolve", text: "One solution is accepted. The solver earns reputation and a portfolio entry." },
];

/**
 * Three-step onboarding (Blueprint C14). All steps live in one form so the choices made in
 * step 1 are submitted at the end; steps are only hidden, never unmounted.
 */
export function OnboardingWizard({
  name,
  domains,
  technologies,
}: {
  name: string;
  domains: DomainOption[];
  technologies: TechnologyOption[];
}) {
  const [step, setStep] = useState(0);
  const [state, action, pending] = useActionState(completeOnboardingAction, initialFormState);
  const firstName = name.split(" ")[0];

  return (
    <div className="w-full max-w-2xl">
      <ol className="mb-6 flex items-center gap-2 text-xs" aria-label="Onboarding progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-2" aria-current={i === step ? "step" : undefined}>
            <span
              className={cn(
                "flex size-5 items-center justify-center rounded-full border font-medium",
                i <= step ? "border-foreground bg-foreground text-background" : "border-border-strong text-muted",
              )}
            >
              {i + 1}
            </span>
            <span className={cn("hidden sm:inline", i === step ? "font-medium text-foreground" : "text-muted")}>{label}</span>
            {i < STEPS.length - 1 && <span aria-hidden className="mx-1 h-px w-6 bg-border-strong" />}
          </li>
        ))}
      </ol>

      <form
        action={action}
        className="rounded-lg border border-border bg-panel p-6 shadow-xs sm:p-8"
        noValidate
        onKeyDown={(e) => {
          // Enter in a text field (e.g. the technology search) must not finish onboarding early.
          if (e.key === "Enter" && e.target instanceof HTMLInputElement && step < STEPS.length - 1) e.preventDefault();
        }}
      >
        <FormMessage state={state} />

        <section hidden={step !== 0} className="flex flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-xl font-semibold tracking-tight">Welcome to Techsoul, {firstName}</h1>
            <p className="text-sm leading-relaxed text-muted">
              Tell us what you work with. It shapes your public profile and, later, the problems we recommend.
              You can change it anytime.
            </p>
          </div>
          <TechnicalFields
            domains={domains}
            technologies={technologies}
            defaults={{ expertiseDomainIds: [], interestDomainIds: [], technologyIds: [], skills: [] }}
            errors={state.fieldErrors}
          />
        </section>

        <section hidden={step !== 1} className="flex flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-xl font-semibold tracking-tight">How Techsoul works</h2>
            <p className="text-sm leading-relaxed text-muted">
              Every problem gets its own workspace, and anyone can create problems or solve them.
            </p>
          </div>
          <ol className="flex flex-col gap-4">
            {FLOW.map((item, i) => (
              <li key={item.title} className="flex gap-4">
                <span className="mt-0.5 font-mono text-xs text-muted">0{i + 1}</span>
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-sm leading-relaxed text-muted">{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="rounded-md bg-surface p-3 text-[13px] leading-relaxed text-muted">
            Solutions stay private to the problem creator until the problem is resolved, and solvers keep the
            rights to their work unless it is accepted.
          </p>
        </section>

        <section hidden={step !== 2} className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold tracking-tight">You’re all set</h2>
          <p className="text-sm leading-relaxed text-muted">
            Techsoul is in its early build. Posting problems and browsing them arrive in the next phases — until
            then, complete your profile so others know what you’re great at.
          </p>
        </section>

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-5">
          {/* Distinct keys matter: without them React reuses the same <button> when the step
              changes, so a click on Continue/Back turns it into the Finish/Skip submit button
              before the browser's default action runs, and the form submits by accident. */}
          {step > 0 ? (
            <Button key="back" variant="ghost" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft aria-hidden /> Back
            </Button>
          ) : (
            <Button key="skip" variant="ghost" type="submit" formAction={skipOnboardingAction} formNoValidate>
              Skip for now
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button key="continue" onClick={() => setStep((s) => s + 1)}>
              Continue <ArrowRight aria-hidden />
            </Button>
          ) : (
            <Button key="finish" type="submit" loading={pending}>
              Finish
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
