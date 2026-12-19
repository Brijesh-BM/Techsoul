import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ConfirmSubmitButton } from "@/components/forms/confirm-submit";
import { ArtifactManager } from "@/components/solutions/artifact-manager";
import { SolutionEditor } from "@/components/solutions/solution-editor";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Alert, Skeleton } from "@/components/ui/states";
import { isSolutionOwner, latestChangeRequest, listLicenses } from "@/modules/solutions/queries";
import { requireVerifiedUser } from "@/modules/auth/dal";
import { withdrawSolutionAction } from "@/modules/solutions/actions";
import { getEditableVersion } from "@/modules/solutions/service";

export const metadata: Metadata = { title: "Edit solution", robots: { index: false } };

export default function EditSolutionPage({ params }: PageProps<"/solutions/[id]/edit">) {
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
        <Editor params={params} />
      </Suspense>
    </div>
  );
}

async function Editor({ params }: Pick<PageProps<"/solutions/[id]/edit">, "params">) {
  const { id } = await params;
  const user = await requireVerifiedUser(`/solutions/${id}/edit`);
  const found = await getEditableVersion(id, user.id);
  if (!found) {
    if (await isSolutionOwner(id, user.id)) redirect(`/solutions/${id}`);
    notFound();
  }
  const { solution, version } = found;
  const licenses = await listLicenses();
  const self = new Map(version.assessments.map((a) => [a.criterionId ?? a.criterionText, a]));
  const changeRequest = solution.status === "CHANGES_REQUESTED" ? await latestChangeRequest(solution.id) : null;

  return (
    <>
      <div className="flex flex-col gap-3">
        <ButtonLink href={`/problems/${solution.problem.id}?tab=solutions`} variant="ghost" size="sm" className="-ml-3 self-start">
          <ArrowLeft aria-hidden /> {solution.problem.title}
        </ButtonLink>
        <PageHeader
          title={version.number > 1 ? `Revise your solution (version ${version.number})` : "Your solution"}
          description="Your draft saves automatically and stays private. After you submit, only you and the problem creator can see it. If it’s accepted on a public problem, it becomes public, including its files. You can unpublish it anytime."
        />
      </div>
      {changeRequest && (
        <Alert tone="warning" title="The creator requested changes">
          <p className="whitespace-pre-wrap">{changeRequest}</p>
        </Alert>
      )}
      <SolutionEditor
        solutionId={solution.id}
        versionNumber={version.number}
        helpLevel={solution.problem.helpLevel}
        criteria={solution.problem.criteria.map((c) => c.text)}
        licenses={licenses}
        artifacts={version.artifacts}
        defaults={{
          title: version.title,
          summary: version.summary,
          explanation: version.explanation,
          instructions: version.instructions,
          noEvidenceReason: version.noEvidenceReason,
          aiDisclosure: version.aiDisclosure,
          licenseId: version.licenseId,
          changeNote: version.changeNote,
          selfCheck: solution.problem.criteria.map((c) => {
            const a = self.get(c.id) ?? self.get(c.text);
            // A criterion reworded since the self-check was saved must be checked again.
            return a && a.criterionText === c.text ? { result: a.result, note: a.note } : { result: null, note: null };
          }),
        }}
      >
        <ArtifactManager solutionId={solution.id} artifacts={version.artifacts} criteria={solution.problem.criteria} />
      </SolutionEditor>
      {solution.status === "DRAFT" && (
        <form action={withdrawSolutionAction} className="border-t border-border pt-5">
          <input type="hidden" name="solutionId" value={solution.id} />
          <ConfirmSubmitButton variant="danger" size="sm" confirmMessage="Discard this draft and its files? This can't be undone.">
            Discard draft
          </ConfirmSubmitButton>
        </form>
      )}
    </>
  );
}
