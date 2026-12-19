"use server";

import { revalidatePath } from "next/cache";
import { VerificationKind } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { str } from "@/lib/form-data";
import { getCurrentUser } from "@/modules/auth/dal";
import type { FormState } from "@/modules/auth/schemas";
import { findPossibleSecrets } from "@/modules/problems/secrets";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { getSolutionForViewer, isStaff } from "@/modules/solutions/service";
import { VERIFICATIONS_PER_DAY, allowedKinds, verificationErrors } from "./rules";

/** Record what you checked on one submitted version. Saving again replaces your earlier record of that kind. */
export async function recordVerificationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user?.emailVerified) return { message: "Sign in with a verified account." };
  const values = {
    kind: str(formData, "kind"),
    outcome: str(formData, "outcome"),
    method: str(formData, "method").trim(),
    environment: str(formData, "environment").trim(),
    commitSha: str(formData, "commitSha").trim().toLowerCase(),
  };

  // Only what this person can open: sealed solutions stay sealed.
  const solution = await getSolutionForViewer(str(formData, "solutionId"), user);
  const version = solution?.versions.find((v) => v.id === str(formData, "versionId"));
  if (!solution || !version?.submittedAt || solution.removedAt || solution.status === "WITHDRAWN") {
    return { message: "This version can't be verified.", values };
  }
  const kinds = allowedKinds({ isSolver: solution.isSolver, isCreator: solution.isCreator, isStaff: isStaff(user) });
  const kind = kinds.find((k) => k === values.kind);
  if (!kind || !(values.kind in VerificationKind)) return { message: "You can't record that for this solution.", values };

  const errors = verificationErrors({ ...values, kind });
  if (Object.keys(errors).length) return { fieldErrors: errors, values };
  if (findPossibleSecrets({ method: values.method, environment: values.environment }).length) {
    return { fieldErrors: { method: "This looks like it contains a password or key. Remove it." }, values };
  }
  const limit = await consumeRateLimit(`verification:${user.id}`, VERIFICATIONS_PER_DAY, 24 * 3600);
  if (!limit.ok) return { message: `That's a lot of checks today. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.`, values };

  const key = { versionId_verifierId_kind: { versionId: version.id, verifierId: user.id, kind } };
  const existing = await db.verificationRecord.findUnique({ where: key, select: { removedAt: true } });
  if (existing?.removedAt) return { message: "A moderator removed your earlier record for this version.", values };
  const data = {
    passed: values.outcome === "passed",
    method: values.method,
    environment: values.environment || null,
    commitSha: values.commitSha || null,
  };
  await db.verificationRecord.upsert({
    where: key,
    create: { versionId: version.id, verifierId: user.id, kind, ...data },
    update: { ...data, createdAt: new Date() },
  });
  revalidatePath(`/solutions/${solution.id}`);
  revalidatePath(`/u/${solution.solver.username}`);
  return { ok: true, message: "Recorded." };
}
