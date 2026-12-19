"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { ContributionKind } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { str } from "@/lib/form-data";
import { getCurrentUser } from "@/modules/auth/dal";
import { toFieldErrors, type FormState } from "@/modules/auth/schemas";
import { notify } from "@/modules/notifications/notify";
import { findPossibleSecrets } from "@/modules/problems/secrets";
import { isHttpUrl } from "@/modules/problems/template-fields";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { awardReputation } from "@/modules/reputation/service";
import { WORKSPACE_OPEN_STATUSES } from "@/modules/workspace/rules";
import { touchParticipant } from "@/modules/workspace/service";
import { CONTRIBUTION_LIMITS as L, REWARDED_PER_CREATOR, USEFUL_CONTRIBUTION_POINTS } from "./rules";

const schema = z.object({
  kind: z.enum(ContributionKind, "Choose what kind of contribution this is."),
  title: z.string().trim().min(L.title.min, `Use at least ${L.title.min} characters.`).max(L.title.max),
  body: z.string().trim().min(L.body.min, `Explain it in at least ${L.body.min} characters.`).max(L.body.max),
  url: z
    .string()
    .trim()
    .max(L.url)
    .refine((v) => v === "" || isHttpUrl(v), "Enter a full link starting with https://")
    .transform((v) => v || null),
});

export async function addContributionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user?.emailVerified) return { message: "Sign in with a verified account." };
  const values = { kind: str(formData, "kind"), title: str(formData, "title"), body: str(formData, "body"), url: str(formData, "url") };
  const parsed = schema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  // Contributions are public, so pasted credentials must not get through.
  const secrets = findPossibleSecrets({ Title: parsed.data.title, Details: parsed.data.body });
  if (secrets.length) return { fieldErrors: { body: "This looks like it contains a password, key or token. Remove it and try again." }, values };

  const problem = await db.problem.findFirst({
    where: { id: str(formData, "problemId"), visibility: "PUBLIC", status: { in: WORKSPACE_OPEN_STATUSES } },
    select: { id: true, title: true, creatorId: true },
  });
  if (!problem) return { message: "This problem isn't taking contributions.", values };
  const limit = await consumeRateLimit(`contribution:${user.id}`, L.perDay, 24 * 3600);
  if (!limit.ok) return { message: `You've reached today's limit. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.`, values };

  await db.$transaction(async (tx) => {
    const created = await tx.contribution.create({ data: { ...parsed.data, problemId: problem.id, authorId: user.id }, select: { id: true } });
    await tx.problemActivity.create({ data: { problemId: problem.id, actorId: user.id, type: "CONTRIBUTION_ADDED", data: { contributionId: created.id } } });
    await touchParticipant(tx, problem.id, user.id);
    await tx.problem.update({ where: { id: problem.id }, data: { lastActivityAt: new Date() } });
  });
  if (problem.creatorId !== user.id) {
    after(() =>
      notify({
        userId: problem.creatorId,
        type: "contribution.added",
        title: `New contribution on “${problem.title}”`,
        body: `someone added a finding: “${parsed.data.title}”. Mark it useful if it helps.`,
        url: `/problems/${problem.id}?tab=investigation`,
      }),
    );
  }
  revalidatePath(`/problems/${problem.id}`);
  return { ok: true, message: "Contribution added." };
}

/** The creator marks someone else's contribution useful. Permanent, and rewarded once. */
export async function markContributionUsefulAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in first." };
  const c = await db.contribution.findFirst({
    where: { id: str(formData, "contributionId"), removedAt: null, usefulAt: null, authorId: { not: user.id }, problem: { creatorId: user.id, status: { not: "REMOVED" } } },
    select: { id: true, title: true, authorId: true, problemId: true },
  });
  if (!c) return { message: "Only the problem creator can mark someone else's contribution, once." };

  const marked = await db.$transaction(async (tx) => {
    const claimed = await tx.contribution.updateMany({ where: { id: c.id, usefulAt: null }, data: { usefulAt: new Date() } });
    if (claimed.count !== 1) return false;
    const fromThisCreator = await tx.contribution.count({ where: { authorId: c.authorId, usefulAt: { not: null }, problem: { creatorId: user.id } } });
    if (fromThisCreator <= REWARDED_PER_CREATOR) {
      await awardReputation(tx, [{ userId: c.authorId, amount: USEFUL_CONTRIBUTION_POINTS, reason: "CONTRIBUTION_USEFUL", sourceType: "Contribution", sourceId: c.id }]);
    }
    await tx.problemActivity.create({ data: { problemId: c.problemId, actorId: user.id, type: "CONTRIBUTION_MARKED_USEFUL", data: { contributionId: c.id } } });
    return true;
  });
  if (marked) {
    after(() =>
      notify({
        userId: c.authorId,
        type: "contribution.useful",
        title: "Your contribution was marked useful",
        body: `the problem creator marked “${c.title}” as useful.`,
        url: `/problems/${c.problemId}?tab=investigation`,
      }),
    );
  }
  revalidatePath(`/problems/${c.problemId}`);
  return { ok: true, message: "Marked as useful." };
}
