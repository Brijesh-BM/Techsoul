import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/modules/auth/dal";
import { signedDownloadUrl } from "@/modules/files/storage";
import { PUBLIC_STATUSES } from "@/modules/problems/constants";
import { consumeRateLimit } from "@/modules/rate-limit/service";

const deny = (message: string, status: number) =>
  new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

/**
 * Authorized download (Blueprint E.6, E.9): checks who may see the file, then redirects to a
 * 5-minute signed storage URL that always downloads as an attachment.
 * - Problem resources: anyone verified when the problem is public; otherwise the creator
 *   (and moderators for pending or removed problems).
 * - Solution artifacts (sealed): the solver, the problem creator and staff — or anyone verified
 *   once the solver published the solution. Drafts: the solver only.
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/files/[id]">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return deny("Sign in to download files.", 401);
  if (!user.emailVerified) return deny("Verify your email to download files.", 403);
  if (!id || id.length > 40) return deny("File not found.", 404);

  const file = await db.fileObject.findUnique({
    where: { id },
    select: {
      key: true,
      originalName: true,
      scanStatus: true,
      problemResources: { select: { problem: { select: { creatorId: true, status: true } } } },
      solutionArtifacts: {
        select: {
          version: {
            select: {
              submittedAt: true,
              solution: { select: { solverId: true, isPublished: true, problem: { select: { creatorId: true } } } },
            },
          },
        },
      },
    },
  });
  if (!file) return deny("File not found.", 404);

  const staff = user.role === "MODERATOR" || user.role === "ADMIN";
  const viaProblem = file.problemResources.some(
    ({ problem }) =>
      problem.creatorId === user.id ||
      PUBLIC_STATUSES.includes(problem.status) ||
      (staff && (problem.status === "PENDING_REVIEW" || problem.status === "REMOVED")),
  );
  const viaSolution = file.solutionArtifacts.some(({ version }) => {
    const s = version.solution;
    if (s.solverId === user.id) return true;
    if (!version.submittedAt) return false;
    return s.problem.creatorId === user.id || staff || s.isPublished;
  });
  if (!viaProblem && !viaSolution) return deny("File not found.", 404);
  if (file.scanStatus === "FLAGGED") return deny("This file was flagged and can't be downloaded.", 403);

  const limit = await consumeRateLimit(`download:${user.id}`, 300, 3600);
  if (!limit.ok) return deny("Too many downloads. Try again later.", 429);

  const url = await signedDownloadUrl(file.key, file.originalName);
  return new Response(null, { status: 303, headers: { Location: url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
