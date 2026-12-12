import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/modules/auth/dal";
import { deleteObject } from "@/modules/files/storage";
import { receiveUpload, storeUpload } from "@/modules/files/upload";
import { PROBLEM_RESOURCES_MAX_BYTES } from "@/modules/files/validation";
import { LIMITS } from "@/modules/problems/constants";
import { fileResourceMetaSchema } from "@/modules/problems/schemas";
import { createFileResource, getOwnedProblem, isActive, resourceBytes } from "@/modules/problems/service";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

/**
 * Upload one file as a problem resource (Blueprint E.9). Multipart form: file, kind, label.
 * Uses the shared upload pipeline: same-origin check, size limit, allowlist + content check,
 * malware scan. A route handler because files may be up to 25 MB.
 */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/problems/[id]/resources">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in to upload files.", 401);
  if (!user.emailVerified) return fail("Verify your email to upload files.", 403);

  const { id } = await ctx.params;
  const problem = await getOwnedProblem(id, user.id);
  if (!problem) return fail("Problem not found.", 404);
  if (problem.status !== "DRAFT" && !isActive(problem.status)) return fail("Resources can't be changed right now.", 409);
  if (problem.resources.length >= LIMITS.resources.max) return fail(`A problem can have at most ${LIMITS.resources.max} resources.`);

  const limit = await consumeRateLimit(`upload:${user.id}`, 30, 3600);
  if (!limit.ok) return fail(`Too many uploads. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.`, 429);

  const upload = await receiveUpload(request);
  if ("error" in upload) return fail(upload.error, upload.status);
  const meta = fileResourceMetaSchema.safeParse({ kind: upload.form.get("kind"), label: upload.form.get("label") || undefined });
  if (!meta.success) return fail("Choose what kind of resource this is.");
  if ((await resourceBytes(problem.id)) + upload.bytes.length > PROBLEM_RESOURCES_MAX_BYTES) {
    return fail("This problem's files would exceed 100 MB in total. Share large files as links.");
  }

  const stored = await storeUpload("problem-resources", upload);
  try {
    const resource = await createFileResource(problem, user.id, { kind: meta.data.kind, label: meta.data.label || upload.name }, stored);
    return Response.json({ id: resource.id, mayExecuteCode: upload.mayExecuteCode }, { status: 201 });
  } catch (error) {
    await deleteObject(stored.key).catch(() => {});
    throw error;
  }
}
