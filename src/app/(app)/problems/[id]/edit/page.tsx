import type { Metadata } from "next";
import { Clock, Lock } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmSubmitButton } from "@/components/forms/confirm-submit";
import { DescribeFields } from "@/components/problems/describe-fields";
import { DetailsFields } from "@/components/problems/details-fields";
import { LiveEditForm } from "@/components/problems/live-edit-form";
import { OutcomeFields } from "@/components/problems/outcome-fields";
import { ProblemOverview } from "@/components/problems/problem-overview";
import { PublishPanel } from "@/components/problems/publish-panel";
import { ResourceManager } from "@/components/problems/resource-manager";
import { DraftStepForm } from "@/components/problems/step-form";
import { TypeFields } from "@/components/problems/type-fields";
import { SuggestTechnology } from "@/components/problems/suggest-technology";
import { WizardProgress } from "@/components/problems/wizard-progress";
import { Button, ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { requireUser } from "@/modules/auth/dal";
import { recomputeTrustLevel } from "@/modules/auth/trust";
import { deleteDraftAction, withdrawFromReviewAction } from "@/modules/problems/actions";
import { requiresAuthorization, WIZARD_STEPS } from "@/modules/problems/constants";
import { getProblemForViewer } from "@/modules/problems/queries";
import {
  evaluate,
  getOwnedProblem,
  isActive,
  needsModeration,
  templateDataOf,
  templateFieldsOf,
  type EditableProblem,
} from "@/modules/problems/service";
import { listTechnologyOptions } from "@/modules/profiles/queries";
import { listActiveCategories, listActiveDomains } from "@/modules/taxonomy/queries";

export const metadata: Metadata = { title: "Edit problem" };

export default function EditProblemPage({ params, searchParams }: PageProps<"/problems/[id]/edit">) {
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
        <Editor params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Editor({ params, searchParams }: PageProps<"/problems/[id]/edit">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/problems/${id}/edit`);
  const problem = await getOwnedProblem(id, user.id);
  if (!problem) notFound();

  if (problem.status === "DRAFT") {
    const raw = Number(Array.isArray(query.step) ? query.step[0] : query.step);
    const step = WIZARD_STEPS.some((s) => s.n === raw) ? raw : 1;
    return <DraftWizard problem={problem} step={step} />;
  }

  if (problem.status === "PENDING_REVIEW") {
    return (
      <EmptyState
        icon={Clock}
        title="Waiting for a moderator"
        description="Your problem can't be edited while it is in review. Withdraw it to make changes, then submit it again."
        action={
          <>
            <ButtonLink href={`/problems/${problem.id}`} variant="secondary">View problem</ButtonLink>
            <form action={withdrawFromReviewAction}>
              <input type="hidden" name="problemId" value={problem.id} />
              <Button type="submit">Withdraw and edit</Button>
            </form>
          </>
        }
      />
    );
  }

  if (!isActive(problem.status)) {
    return (
      <EmptyState
        icon={Lock}
        title="This problem can no longer be edited"
        description="Resolved, closed and removed problems keep their requirements as they were."
        action={<ButtonLink href={`/problems/${problem.id}`}>View problem</ButtonLink>}
      />
    );
  }

  const [technologies, trustLevel] = await Promise.all([listTechnologyOptions(), recomputeTrustLevel(user.id)]);
  return (
    <>
      <PageHeader
        title="Edit problem"
        description="Changes to the requirements are saved as a new revision, so solvers can see what changed and when."
      />
      <LiveEditForm
        problemId={problem.id}
        domainName={problem.domain.name}
        technologies={technologies}
        technologyIds={problem.technologies.map((t) => t.technologyId)}
        describe={describeDefaults(problem)}
        templateFields={templateFieldsOf(problem)}
        templateValues={templateDataOf(problem)}
        needsAuthorization={requiresAuthorization(problem.category.slug, problem.domain.slug)}
        authorization={{ statement: problem.authorizationStatement, confirmed: problem.authorizationConfirmedAt !== null }}
        outcome={outcomeDefaults(problem)}
        trustLevel={trustLevel}
      />
      <section className="flex flex-col gap-5 border-t border-border pt-8">
        <ResourceManager problemId={problem.id} resources={problem.resources} />
      </section>
    </>
  );
}

function describeDefaults(p: EditableProblem) {
  return {
    title: p.title,
    summary: p.summary,
    description: p.description,
    currentBehavior: p.currentBehavior,
    expectedBehavior: p.expectedBehavior,
    attempted: p.attempted,
    constraints: p.constraints,
    difficulty: p.difficulty,
    estimatedEffort: p.estimatedEffort,
  };
}

function outcomeDefaults(p: EditableProblem) {
  return {
    expectedOutcome: p.expectedOutcome,
    criteria: p.criteria,
    reviewWithinDays: p.reviewWithinDays,
    helpLevel: p.helpLevel,
    deadline: p.deadlineAt ? p.deadlineAt.toISOString().slice(0, 10) : "",
  };
}

const STEP_INTRO: Record<number, { title: string; description: string }> = {
  1: { title: "What kind of problem?", description: "The type and domain decide which questions come next." },
  2: { title: "Describe the problem", description: "Clear, specific context gets better solutions. Your draft saves automatically." },
  3: { title: "Domain details", description: "Questions specific to the domain you chose." },
  4: { title: "Outcome, criteria and resources", description: "Define what success looks like and attach anything that helps solvers reproduce the problem." },
  5: { title: "Preview and publish", description: "This is exactly what solvers will see." },
};

async function DraftWizard({ problem, step }: { problem: EditableProblem; step: number }) {
  const user = await requireUser();
  const intro = STEP_INTRO[step];

  let body;
  if (step === 1) {
    const [categories, domains, technologies] = await Promise.all([listActiveCategories(), listActiveDomains(), listTechnologyOptions()]);
    body = (
      <DraftStepForm problemId={problem.id} step={1} autosave={false} after={<SuggestTechnology />}>
        <TypeFields
          categories={categories}
          domains={domains}
          technologies={technologies}
          defaults={{ categoryId: problem.categoryId, domainId: problem.domainId, technologyIds: problem.technologies.map((t) => t.technologyId) }}
        />
      </DraftStepForm>
    );
  } else if (step === 2) {
    body = (
      <DraftStepForm problemId={problem.id} step={2}>
        <DescribeFields problemId={problem.id} defaults={describeDefaults(problem)} />
      </DraftStepForm>
    );
  } else if (step === 3) {
    body = (
      <DraftStepForm problemId={problem.id} step={3}>
        <DetailsFields
          domainName={problem.domain.name}
          fields={templateFieldsOf(problem)}
          values={templateDataOf(problem)}
          needsAuthorization={requiresAuthorization(problem.category.slug, problem.domain.slug)}
          authorization={{ statement: problem.authorizationStatement, confirmed: problem.authorizationConfirmedAt !== null }}
        />
      </DraftStepForm>
    );
  } else if (step === 4) {
    const trustLevel = await recomputeTrustLevel(user.id);
    body = (
      <DraftStepForm problemId={problem.id} step={4} after={<ResourceManager problemId={problem.id} resources={problem.resources} />}>
        <OutcomeFields defaults={outcomeDefaults(problem)} trustLevel={trustLevel} />
      </DraftStepForm>
    );
  } else {
    const [view, trustLevel, moderate] = await Promise.all([
      getProblemForViewer(problem.id, user),
      recomputeTrustLevel(user.id),
      needsModeration(user.id, user.role),
    ]);
    if (!view) notFound();
    body = (
      <div className="flex flex-col gap-8">
        <PublishPanel problemId={problem.id} report={evaluate(problem, trustLevel)} goesToModeration={moderate} moderationNote={problem.moderationNote} />
        <div className="rounded-lg border border-border p-6 sm:p-8">
          <p className="mb-6 text-xs font-medium tracking-wide text-muted uppercase">Preview</p>
          <ProblemOverview problem={view} canDownload />
        </div>
        <div className="flex items-center justify-between border-t border-border pt-5">
          <ButtonLink href={`/problems/${problem.id}/edit?step=4`} variant="ghost">Back</ButtonLink>
          {!problem.publishedAt && (
            <form action={deleteDraftAction}>
              <input type="hidden" name="problemId" value={problem.id} />
              <ConfirmSubmitButton variant="danger" size="sm" confirmMessage="Delete this draft and its files? This can't be undone.">
                Delete draft
              </ConfirmSubmitButton>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader title={intro.title} description={intro.description} />
      <WizardProgress current={step} problemId={problem.id} />
      {body}
    </>
  );
}
