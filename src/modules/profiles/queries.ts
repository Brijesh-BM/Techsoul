import "server-only";
import { db } from "@/lib/db";
import { PUBLIC_STATUSES } from "@/modules/problems/constants";

const technicalSelect = {
  domains: {
    select: { kind: true, domain: { select: { id: true, slug: true, name: true, icon: true } } },
    orderBy: { domain: { sortOrder: "asc" } },
  },
  technologies: {
    select: { technology: { select: { id: true, slug: true, name: true, kind: true } } },
    orderBy: { technology: { name: "asc" } },
  },
  skills: { select: { name: true }, orderBy: { name: "asc" } },
} as const;

/**
 * Public profile by username (case-insensitive). Respects the user's privacy settings (v1 §18.4):
 * email is never exposed; location and links only when the user allows it.
 */
export async function getPublicProfile(username: string) {
  const user = await db.user.findUnique({
    where: { usernameKey: username.toLowerCase() },
    select: {
      id: true,
      username: true,
      status: true,
      createdAt: true,
      profile: true,
      ...technicalSelect,
    },
  });
  if (!user || user.status !== "ACTIVE" || !user.profile) return null;

  const p = user.profile;
  return {
    id: user.id,
    username: user.username,
    memberSince: user.createdAt,
    displayName: p.displayName,
    headline: p.headline,
    bio: p.bio,
    avatarKey: p.avatarKey,
    location: p.showLocation ? p.location : null,
    links: p.showLinks
      ? { website: p.websiteUrl, github: p.githubUrl, linkedin: p.linkedinUrl }
      : { website: null, github: null, linkedin: null },
    expertise: user.domains.filter((d) => d.kind === "EXPERTISE").map((d) => d.domain),
    interests: user.domains.filter((d) => d.kind === "INTEREST").map((d) => d.domain),
    technologies: user.technologies.map((t) => t.technology),
    skills: user.skills.map((s) => s.name),
  };
}

export type PublicProfile = NonNullable<Awaited<ReturnType<typeof getPublicProfile>>>;

/** Everything the owner can edit. Call only with the signed-in user's id. */
export async function getEditableProfile(userId: string) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { username: true, profile: true, ...technicalSelect },
  });
  return {
    username: user.username,
    profile: user.profile!,
    expertiseDomainIds: user.domains.filter((d) => d.kind === "EXPERTISE").map((d) => d.domain.id),
    interestDomainIds: user.domains.filter((d) => d.kind === "INTEREST").map((d) => d.domain.id),
    technologyIds: user.technologies.map((t) => t.technology.id),
    skills: user.skills.map((s) => s.name),
  };
}

/** Options for the technology picker: approved technologies grouped by kind. */
export async function listTechnologyOptions() {
  return db.technology.findMany({
    where: { isApproved: true },
    select: { id: true, name: true, kind: true },
    orderBy: { name: "asc" },
  });
}

/** Platform activity for the profile (v1 §4.2). Counts public, non-deleted activity only. */
export async function getActivitySummary(userId: string) {
  const [problemsCreated, solutionsSubmitted, acceptedSolutions, discussionReplies] = await Promise.all([
    db.problem.count({ where: { creatorId: userId, status: { in: PUBLIC_STATUSES }, visibility: "PUBLIC" } }),
    db.solution.count({ where: { solverId: userId, firstSubmittedAt: { not: null }, removedAt: null } }),
    db.solution.count({ where: { solverId: userId, status: "ACCEPTED", removedAt: null } }),
    db.comment.count({ where: { authorId: userId, deletedAt: null, removedAt: null, problem: { status: { in: PUBLIC_STATUSES } } } }),
  ]);
  return { problemsCreated, solutionsSubmitted, acceptedSolutions, discussionReplies };
}
