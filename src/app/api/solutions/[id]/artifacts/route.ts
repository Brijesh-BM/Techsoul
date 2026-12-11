import type { NextRequest } from "next/server";
import { z } from "zod";
import { ArtifactFamily } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/modules/auth/dal";
import { deleteObject } from "@/modules/files/storage";
import { receiveUpload, storeUpload } from "@/modules/files/upload";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { SOLUTION_LIMITS } from "@/modules/solutions/rules";
import { getEditableVersion, versionBytes } from "@/modules/solutions/service";

const fail = (error: string, status = 400) => Response.json({ error }, { status });
const meta = z.object({
  family: z.enum(ArtifactFamily),
  label: z.string().trim().max(SOLUTION_LIMITS.artifactLabel.max).optional(),
  isEvidence: z.boolean(),
});

/** Upload a file artifact to the solver's draft version (Blueprint E.9: 25 MB/file, 100 MB/version). */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/solutions/[id]/artifacts">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in to upload files.", 401);
  if (!user.emailVerified) return fail("Verify your email to upload files.", 403);
  const { id } = await ctx.params;
  const found = await getEditableVersion(id, user.id);
  if (!found) return fail("This solution can't be edited right now.", 409);
  if (found.version.artifacts.length >= SOLUTION_LIMITS.artifacts.max) return fail(`A version can have at most ${SOLUTION_LIMITS.artifacts.max} artifacts.`);

  const limit = await consumeRateLimit(`upload:${user.id}`, 30, 3600);
  if (!limit.ok) return fail(`Too many uploads. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.`, 429);

  const upload = await receiveUpload(request);
  if ("error" in upload) return fail(upload.error, upload.status);
  const parsed = meta.safeParse({
    family: upload.form.get("family"),
    label: upload.form.get("label") || undefined,
    isEvidence: upload.form.get("isEvidence") === "on",
  });
  if (!parsed.success) return fail("Choose the artifact type.");
  if ((await versionBytes(found.version.id)) + upload.bytes.length > SOLUTION_LIMITS.versionBytes) {
    return fail("This version's files would exceed 100 MB. Share large artifacts as links.");
  }

  const stored = await storeUpload("solution-artifacts", upload);
  try {
    const artifact = await db.solutionArtifact.create({
      data: {
        version: { connect: { id: found.version.id } },
        family: parsed.data.family,
        source: "FILE",
        label: parsed.data.label || upload.name,
        isEvidence: parsed.data.isEvidence,
        order: found.version.artifacts.length,
        file: { create: { ...stored, ownerId: user.id, scanStatus: "CLEAN" as const } },
      },
      select: { id: true },
    });
    return Response.json({ id: artifact.id, mayExecuteCode: upload.mayExecuteCode }, { status: 201 });
  } catch (error) {
    await deleteObject(stored.key).catch(() => {});
    throw error;
  }
}
