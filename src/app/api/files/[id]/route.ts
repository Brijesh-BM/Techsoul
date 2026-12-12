import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/modules/auth/dal";
import { authorizeDownload } from "@/modules/files/access";
import { signedDownloadUrl } from "@/modules/files/storage";
import { consumeRateLimit } from "@/modules/rate-limit/service";

const deny = (message: string, status: number) =>
  new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

/**
 * Authorized download (Blueprint E.6, E.9): checks who may see the file, then redirects to a
 * 5-minute signed storage URL that always downloads as an attachment.
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/files/[id]">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return deny("Sign in to download files.", 401);
  if (!user.emailVerified) return deny("Verify your email to download files.", 403);

  const access = await authorizeDownload(id, user);
  if ("error" in access) {
    return access.error === "flagged" ? deny("This file was flagged and can't be downloaded.", 403) : deny("File not found.", 404);
  }
  const limit = await consumeRateLimit(`download:${user.id}`, 300, 3600);
  if (!limit.ok) return deny("Too many downloads. Try again later.", 429);

  const url = await signedDownloadUrl(access.key, access.name);
  return new Response(null, { status: 303, headers: { Location: url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
