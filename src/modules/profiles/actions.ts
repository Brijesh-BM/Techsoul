"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { generateToken } from "@/lib/crypto";
import { requireUser } from "@/modules/auth/dal";
import { toFieldErrors, type FormState } from "@/modules/auth/schemas";
import { AVATAR_MAX_BYTES, processAvatar, sniffImageType } from "@/modules/files/images";
import { deleteObject, putObject } from "@/modules/files/storage";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { profileSchema, technicalProfileSchema, type TechnicalProfileInput } from "./schemas";

function str(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

function strings(formData: FormData, key: string) {
  return formData.getAll(key).filter((v): v is string => typeof v === "string");
}

function revalidateProfile(username: string) {
  revalidatePath(`/u/${username}`);
  revalidatePath("/profile/edit");
}

// ── Basic information ─────────────────────────────────────────

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/profile/edit");
  const parsed = profileSchema.safeParse({
    displayName: str(formData, "displayName"),
    headline: str(formData, "headline"),
    bio: str(formData, "bio"),
    location: str(formData, "location"),
    websiteUrl: str(formData, "websiteUrl"),
    githubUrl: str(formData, "githubUrl"),
    linkedinUrl: str(formData, "linkedinUrl"),
    showLocation: formData.get("showLocation"),
    showLinks: formData.get("showLinks"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  await db.userProfile.update({ where: { userId: user.id }, data: parsed.data });
  revalidateProfile(user.username);
  return { ok: true, message: "Profile saved." };
}

// ── Technical information ─────────────────────────────────────

function parseTechnical(formData: FormData) {
  return technicalProfileSchema.safeParse({
    expertiseDomainIds: strings(formData, "expertiseDomainIds"),
    interestDomainIds: strings(formData, "interestDomainIds"),
    technologyIds: strings(formData, "technologyIds"),
    skills: str(formData, "skills"),
  });
}

/** Replace the user's domains, technologies and skills. Unknown or inactive ids are rejected. */
async function saveTechnical(userId: string, input: TechnicalProfileInput): Promise<string | null> {
  const domainIds = [...new Set([...input.expertiseDomainIds, ...input.interestDomainIds])];
  const [domainCount, techCount] = await Promise.all([
    db.domain.count({ where: { id: { in: domainIds }, isActive: true } }),
    db.technology.count({ where: { id: { in: input.technologyIds }, isApproved: true } }),
  ]);
  if (domainCount !== domainIds.length || techCount !== input.technologyIds.length) {
    return "Some selections are no longer available. Refresh the page and try again.";
  }

  await db.$transaction([
    db.userDomain.deleteMany({ where: { userId } }),
    db.userTechnology.deleteMany({ where: { userId } }),
    db.userSkill.deleteMany({ where: { userId } }),
    db.userDomain.createMany({
      data: [
        ...input.expertiseDomainIds.map((domainId) => ({ userId, domainId, kind: "EXPERTISE" as const })),
        ...input.interestDomainIds.map((domainId) => ({ userId, domainId, kind: "INTEREST" as const })),
      ],
    }),
    db.userTechnology.createMany({ data: input.technologyIds.map((technologyId) => ({ userId, technologyId })) }),
    db.userSkill.createMany({ data: input.skills.map((name) => ({ userId, name })) }),
  ]);
  return null;
}

export async function updateTechnicalProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/profile/edit");
  const parsed = parseTechnical(formData);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const error = await saveTechnical(user.id, parsed.data);
  if (error) return { message: error };
  revalidateProfile(user.username);
  return { ok: true, message: "Technical profile saved." };
}

// ── Onboarding (Blueprint C14) ────────────────────────────────

export async function completeOnboardingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/onboarding");
  const parsed = parseTechnical(formData);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const error = await saveTechnical(user.id, parsed.data);
  if (error) return { message: error };
  await db.user.update({ where: { id: user.id }, data: { onboardingCompletedAt: new Date() } });
  revalidateProfile(user.username);
  redirect("/home?welcome=1");
}

export async function skipOnboardingAction(): Promise<void> {
  const user = await requireUser("/onboarding");
  await db.user.update({ where: { id: user.id }, data: { onboardingCompletedAt: new Date() } });
  redirect("/home");
}

// ── Avatar ────────────────────────────────────────────────────

export async function uploadAvatarAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/profile/edit");
  const limit = await consumeRateLimit(`avatar:${user.id}`, 10, 60 * 60);
  if (!limit.ok) return { message: `Too many uploads. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };

  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { fieldErrors: { avatar: "Choose an image to upload." } };
  if (file.size > AVATAR_MAX_BYTES) return { fieldErrors: { avatar: "The image must be 2 MB or smaller." } };

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!sniffImageType(bytes)) return { fieldErrors: { avatar: "Use a PNG, JPEG or WebP image." } };

  let processed: Uint8Array;
  try {
    processed = await processAvatar(bytes);
  } catch {
    return { fieldErrors: { avatar: "This image couldn't be read. Try a different file." } };
  }

  const key = `avatars/${generateToken(24)}.webp`;
  await putObject(key, processed, "image/webp");

  const previous = await db.userProfile.findUnique({ where: { userId: user.id }, select: { avatarKey: true } });
  await db.userProfile.update({ where: { userId: user.id }, data: { avatarKey: key } });
  if (previous?.avatarKey) await deleteObject(previous.avatarKey).catch(() => undefined);

  revalidateProfile(user.username);
  return { ok: true, message: "Profile picture updated." };
}

export async function removeAvatarAction(_prev: FormState): Promise<FormState> {
  const user = await requireUser("/profile/edit");
  const profile = await db.userProfile.findUnique({ where: { userId: user.id }, select: { avatarKey: true } });
  if (!profile?.avatarKey) return { ok: true, message: "No profile picture to remove." };

  await db.userProfile.update({ where: { userId: user.id }, data: { avatarKey: null } });
  await deleteObject(profile.avatarKey).catch(() => undefined);
  revalidateProfile(user.username);
  return { ok: true, message: "Profile picture removed." };
}
