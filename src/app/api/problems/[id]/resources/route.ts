import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { generateToken } from "@/lib/crypto";
import { getCurrentUser } from "@/modules/auth/dal";
import { deleteObject, putObject } from "@/modules/files/storage";
import { checkUpload, cleanFileName, FILE_MAX_BYTES, PROBLEM_RESOURCES_MAX_BYTES } from "@/modules/files/validation";
import { LIMITS } from "@/modules/problems/constants";
import { fileResourceMetaSchema } from "@/modules/problems/schemas";
import { getOwnedProblem, isActive, resourceBytes } from "@/modules/problems/service";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

/**
 * Upload one file as a problem resource (Blueprint E.9). Multipart form: file, kind, label.
 * Route handler rather than a Server Action because files may be up to 25 MB.
 */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/problems/[id]/resources">) {
  // Same-origin only (the session cookie is SameSite=Lax, this is defence in depth).
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return fail("Invalid origin.", 403);

  const user = await getCurrentUser();
  if (!user) return fail("Sign in to upload files.", 401);
  if (!user.emailVerified) return fail("Verify your email to upload files.", 403);

  const { id } = await ctx.params;
  const problem = await getOwnedProblem(id, user.id);
  if (!problem) return fail("Problem not found.", 404);
  if (problem.status !== "DRAFT" && !isActive(problem.status)) return fail("Resources can't be changed right now.", 409);
  if (problem.resources.length >= LIMITS.resources.max) return fail(`A problem can have at most ${LIMITS.resources.max} resources.`);

  // Refuse oversized bodies before reading them (multipart overhead allowance: 1 MB).
  const length = Number(request.headers.get("content-length"));
  if (!length) return fail("Missing content length.", 411);
  if (length > FILE_MAX_BYTES + 1024 * 1024) return fail("Files can be at most 25 MB. Share larger files as a link.", 413);

  const limit = await consumeRateLimit(`upload:${user.id}`, 30, 3600);
  if (!limit.ok) return fail(`Too many uploads. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.`, 429);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Could not read the upload.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Choose a file to upload.");
  const meta = fileResourceMetaSchema.safeParse({ kind: form.get("kind"), label: form.get("label") || undefined });
  if (!meta.success) return fail("Choose what kind of resource this is.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const name = cleanFileName(file.name);
  const check = checkUpload(name, bytes);
  if (!check.ok) return fail(check.error);
  if ((await resourceBytes(problem.id)) + bytes.length > PROBLEM_RESOURCES_MAX_BYTES) {
    return fail("This problem's files would exceed 100 MB in total. Share large files as links.");
  }

  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const key = `problem-resources/${generateToken(24)}`;
  await putObject(key, bytes, check.mimeType);

  try {
    const resource = await db.problemResource.create({
      data: {
        problem: { connect: { id: problem.id } },
        kind: meta.data.kind,
        label: meta.data.label || name,
        order: problem.resources.length,
        file: {
          create: {
            key,
            ownerId: user.id,
            originalName: name,
            extension: check.extension,
            mimeType: check.mimeType,
            size: bytes.length,
            sha256,
            // MVP: allowlist + content validation passed. A malware scanner is added in Phase 8 (E.9).
            scanStatus: "CLEAN" as const,
          },
        },
      },
      select: { id: true },
    });
    if (problem.status !== "DRAFT") await db.problem.update({ where: { id: problem.id }, data: { lastActivityAt: new Date() } });
    return Response.json({ id: resource.id, mayExecuteCode: check.mayExecuteCode }, { status: 201 });
  } catch (error) {
    await deleteObject(key).catch(() => {});
    throw error;
  }
}
