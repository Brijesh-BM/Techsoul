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
 * Public problem resources require a verified account; drafts and pending problems are
 * limited to the creator (and moderators for pending ones).
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/files/[id]">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return deny("Sign in to download files.", 401);
  if (!user.emailVerified) return deny("Verify your email to download files.", 403);

  const file = await db.fileObject.findUnique({
    where: { id },
    select: {
      key: true,
      originalName: true,
      scanStatus: true,
      problemResources: { select: { problem: { select: { creatorId: true, status: true } } } },
    },
  });
  const problem = file?.problemResources[0]?.problem;
  if (!file || !problem) return deny("File not found.", 404);

  const moderator = user.role === "MODERATOR" || user.role === "ADMIN";
  const allowed =
    problem.creatorId === user.id ||
    PUBLIC_STATUSES.includes(problem.status) ||
    (moderator && (problem.status === "PENDING_REVIEW" || problem.status === "REMOVED"));
  if (!allowed) return deny("File not found.", 404);
  if (file.scanStatus === "FLAGGED") return deny("This file was flagged and can't be downloaded.", 403);

  const limit = await consumeRateLimit(`download:${user.id}`, 300, 3600);
  if (!limit.ok) return deny("Too many downloads. Try again later.", 429);

  const url = await signedDownloadUrl(file.key, file.originalName);
  return new Response(null, { status: 303, headers: { Location: url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
