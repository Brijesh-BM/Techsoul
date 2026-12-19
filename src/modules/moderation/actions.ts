"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { ReportReason, ReportTargetType, TechnologyKind } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { str } from "@/lib/form-data";
import { recordAudit } from "@/modules/audit/service";
import { getCurrentUser, type CurrentUser } from "@/modules/auth/dal";
import type { FormState } from "@/modules/auth/schemas";
import { notify } from "@/modules/notifications/notify";
import { consumeRateLimit, formatRetryAfter } from "@/modules/rate-limit/service";
import { awardReputation } from "@/modules/reputation/service";
import { refreshReviewState, refreshSolutionCount } from "@/modules/solutions/service";
import { refreshProblemCounters } from "@/modules/workspace/service";
import { cleanTechnologyName, REMOVAL_PENALTY, REPORT_REASONS, REPORTS_PER_DAY } from "./rules";
import { canReport, describeTarget, suspendUser } from "./service";

const isStaff = (u: CurrentUser | null): u is CurrentUser => u?.role === "MODERATOR" || u?.role === "ADMIN";
const isAdmin = (u: CurrentUser | null): u is CurrentUser => u?.role === "ADMIN";

// ── Reporting (D.12) ───────────────────────────────────────────

export async function fileReportAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sign in to report content." };
  if (!user.emailVerified) return { message: "Verify your email to report content." };
  const targetType = str(formData, "targetType") as ReportTargetType;
  const targetId = str(formData, "targetId");
  const reason = str(formData, "reason") as ReportReason;
  if (!(targetType in ReportTargetType) || !(reason in REPORT_REASONS)) return { message: "Choose a reason." };
  if (!(await canReport(targetType, targetId, user.id))) return { message: "This content can't be reported." };
  const details = str(formData, "details").trim().slice(0, 1000) || null;

  const duplicate = await db.report.count({ where: { reporterId: user.id, targetType, targetId, status: "OPEN" } });
  if (duplicate) return { ok: true, message: "You already reported this. A moderator will look at it." };
  const limit = await consumeRateLimit(`report:${user.id}`, REPORTS_PER_DAY, 24 * 3600);
  if (!limit.ok) return { message: `You've sent many reports today. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };

  await db.report.create({ data: { reporterId: user.id, targetType, targetId, reason, details } });
  revalidatePath("/admin/reports");
  return { ok: true, message: "Thanks — a moderator will review this. Reported content is never removed without a record." };
}

// ── Resolving reports (v1 §17.1, §17.3) ────────────────────────

/** Hide content (kept for the record), penalise the author once, close all open reports on it. */
export async function resolveReportAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const staff = await getCurrentUser();
  if (!isStaff(staff)) return { message: "Moderators only." };
  const report = await db.report.findUnique({ where: { id: str(formData, "reportId") } });
  if (!report || report.status !== "OPEN") return { message: "This report is already resolved." };
  const action = str(formData, "action");
  const note = str(formData, "note").trim().slice(0, 1000) || null;
  const target = await describeTarget(report.targetType, report.targetId);

  if (action === "dismiss") {
    await db.$transaction(async (tx) => {
      await tx.report.update({ where: { id: report.id }, data: { status: "DISMISSED", resolvedById: staff.id, resolution: note, resolvedAt: new Date() } });
      await recordAudit({ actorId: staff.id, action: "moderation.report.dismiss", targetType: report.targetType, targetId: report.targetId, metadata: { reportId: report.id, note } }, tx);
    });
  } else if (action === "remove" || action === "suspend") {
    if (!target.exists) return { message: "The reported content no longer exists." };
    if (action === "suspend" && (!target.authorId || target.authorId === staff.id)) return { message: "There is no author to suspend." };
    const authorRole = target.authorId ? (await db.user.findUnique({ where: { id: target.authorId }, select: { role: true } }))?.role : null;
    if (action === "suspend" && authorRole && authorRole !== "USER" && !isAdmin(staff)) return { message: "Only admins can suspend staff." };

    await db.$transaction(async (tx) => {
      if (action === "remove") await removeContent(tx, report.targetType, report.targetId, report.reason);
      if (action === "suspend") await suspendUser(tx, target.authorId!, note ?? REPORT_REASONS[report.reason]);
      if (target.authorId && report.targetType !== "USER") {
        await awardReputation(tx, [{ userId: target.authorId, amount: REMOVAL_PENALTY, reason: "CONTENT_REMOVED", sourceType: report.targetType, sourceId: report.targetId }]);
      }
      await tx.report.updateMany({
        where: { targetType: report.targetType, targetId: report.targetId, status: "OPEN" },
        data: { status: "ACTIONED", resolvedById: staff.id, resolution: note ?? action, resolvedAt: new Date() },
      });
      await recordAudit(
        { actorId: staff.id, action: action === "remove" ? "moderation.content.remove" : "moderation.user.suspend", targetType: report.targetType, targetId: report.targetId, metadata: { reportId: report.id, reason: report.reason, note } },
        tx,
      );
    });
    if (target.authorId && action === "remove") {
      after(() =>
        notify({
          userId: target.authorId!,
          type: "moderation.removed",
          title: "Content removed by a moderator",
          body: `a moderator removed your ${report.targetType.toLowerCase()} (${REPORT_REASONS[report.reason]}).${note ? ` Note: ${note}` : ""} Contact support if you think this is a mistake.`,
          url: target.url,
          email: true,
        }),
      );
    }
  } else {
    return { message: "Choose an action." };
  }
  if (report.reporterId) {
    after(() =>
      notify({
        userId: report.reporterId!,
        type: "moderation.report_resolved",
        title: "Your report was reviewed",
        body: action === "dismiss" ? "a moderator reviewed your report and found no violation. Thank you for helping." : "a moderator acted on your report. Thank you for helping keep Techsoul safe.",
        url: target.url,
      }),
    );
  }
  revalidatePath("/admin/reports");
  revalidatePath("/admin");
  return { ok: true, message: action === "dismiss" ? "Report dismissed." : "Action taken and recorded." };
}

async function removeContent(tx: Parameters<Parameters<typeof db.$transaction>[0]>[0], type: ReportTargetType, id: string, reason: ReportReason) {
  const now = new Date();
  if (type === "PROBLEM") {
    await tx.problem.update({ where: { id }, data: { status: "REMOVED" } });
    if (reason === "MALICIOUS_FILE") await tx.fileObject.updateMany({ where: { problemResources: { some: { problemId: id } } }, data: { scanStatus: "FLAGGED" } });
  } else if (type === "COMMENT") {
    const c = await tx.comment.update({ where: { id }, data: { removedAt: now }, select: { problemId: true } });
    await tx.clarification.updateMany({ where: { commentId: id, unpinnedAt: null }, data: { unpinnedAt: now } });
    await tx.problemActivity.updateMany({ where: { type: "DISCUSSION_STARTED", data: { path: ["commentId"], equals: id } }, data: { data: { commentId: id, deleted: true } } });
    await refreshProblemCounters(tx, c.problemId, false);
  } else if (type === "SOLUTION") {
    const s = await tx.solution.update({
      where: { id },
      data: { removedAt: now, isPublished: false },
      select: { problemId: true, solverId: true, status: true },
    });
    if (reason === "MALICIOUS_FILE") {
      await tx.fileObject.updateMany({ where: { solutionArtifacts: { some: { version: { solutionId: id } } } }, data: { scanStatus: "FLAGGED" } });
    }
    // Reverse any reputation previously awarded for this solution (append-only compensating rows).
    const earned = await tx.reputationEvent.findMany({
      where: { sourceType: "Solution", sourceId: id, userId: s.solverId, amount: { gt: 0 } },
      select: { reason: true, amount: true },
    });
    const reversals = earned.map((e) => ({
      userId: s.solverId,
      amount: -e.amount,
      reason: `REVERSED_${e.reason}`,
      sourceType: "Solution",
      sourceId: id,
    }));
    // If this was the accepted solution that resolved the problem, also reverse the creator's resolution bonus.
    if (s.status === "ACCEPTED") {
      const resolvedEvents = await tx.reputationEvent.findMany({
        where: { sourceType: "Problem", sourceId: s.problemId, reason: "PROBLEM_RESOLVED", amount: { gt: 0 } },
        select: { userId: true, amount: true },
      });
      for (const re of resolvedEvents) {
        reversals.push({
          userId: re.userId,
          amount: -re.amount,
          reason: "REVERSED_PROBLEM_RESOLVED",
          sourceType: "Problem",
          sourceId: s.problemId,
        });
      }
    }
    if (reversals.length) await awardReputation(tx, reversals);
    await refreshSolutionCount(tx, s.problemId);
    await refreshReviewState(tx, s.problemId);
  } else if (type === "CONTRIBUTION") {
    const c = await tx.contribution.update({
      where: { id },
      data: { removedAt: now },
      select: { authorId: true },
    });
    const contribEvents = await tx.reputationEvent.findMany({
      where: { sourceType: "Contribution", sourceId: id, userId: c.authorId, amount: { gt: 0 } },
      select: { reason: true, amount: true },
    });
    if (contribEvents.length) {
      await awardReputation(
        tx,
        contribEvents.map((e) => ({
          userId: c.authorId,
          amount: -e.amount,
          reason: `REVERSED_${e.reason}`,
          sourceType: "Contribution",
          sourceId: id,
        })),
      );
    }
  } else if (type === "VERIFICATION") {
    await tx.verificationRecord.update({ where: { id }, data: { removedAt: now } });
  } else {
    await suspendUser(tx, id, "Removed after a report");
  }
}

/** Restore content removed by moderation (mistakes happen; recorded). */
export async function restoreContentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const staff = await getCurrentUser();
  if (!isStaff(staff)) return { message: "Moderators only." };
  const type = str(formData, "targetType") as ReportTargetType;
  const id = str(formData, "targetId");
  await db.$transaction(async (tx) => {
    if (type === "PROBLEM") {
      const p = await tx.problem.findUnique({ where: { id }, select: { status: true, resolvedSolutionId: true, closedAt: true } });
      if (p?.status === "REMOVED") await tx.problem.update({ where: { id }, data: { status: p.resolvedSolutionId ? "RESOLVED" : p.closedAt ? "CLOSED" : "OPEN" } });
      if (p?.status === "REMOVED" && !p.resolvedSolutionId && !p.closedAt) await refreshReviewState(tx, id);
    } else if (type === "COMMENT") {
      const c = await tx.comment.update({ where: { id }, data: { removedAt: null }, select: { problemId: true } });
      await refreshProblemCounters(tx, c.problemId, false);
    } else if (type === "SOLUTION") {
      const s = await tx.solution.update({ where: { id }, data: { removedAt: null }, select: { problemId: true, status: true } });
      await refreshSolutionCount(tx, s.problemId);
      await refreshReviewState(tx, s.problemId);
      if (s.status === "ACCEPTED") {
        await tx.reputationEvent.deleteMany({
          where: { sourceType: "Problem", sourceId: s.problemId, reason: "REVERSED_PROBLEM_RESOLVED" },
        });
      }
    } else if (type === "CONTRIBUTION") {
      await tx.contribution.update({ where: { id }, data: { removedAt: null } });
    } else if (type === "VERIFICATION") {
      await tx.verificationRecord.update({ where: { id }, data: { removedAt: null } });
    }
    await tx.reputationEvent.deleteMany({
      where: {
        sourceType: type,
        sourceId: id,
        OR: [{ reason: "CONTENT_REMOVED" }, { reason: { startsWith: "REVERSED_" } }],
      },
    });
    await recordAudit({ actorId: staff.id, action: "moderation.content.restore", targetType: type, targetId: id }, tx);
  });
  revalidatePath("/admin/problems");
  revalidatePath("/admin/reports");
  return { ok: true, message: "Restored." };
}

// ── Users (v1 §17.1) ───────────────────────────────────────────

export async function setUserStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const staff = await getCurrentUser();
  if (!isStaff(staff)) return { message: "Moderators only." };
  const target = await db.user.findUnique({ where: { id: str(formData, "userId") }, select: { id: true, role: true, status: true } });
  if (!target || target.id === staff.id) return { message: "You can't change this account." };
  if (target.role !== "USER" && !isAdmin(staff)) return { message: "Only admins can change staff accounts." };
  if (target.status === "DELETED") return { message: "This account was deleted." };
  const suspend = str(formData, "suspend") === "1";
  const reason = str(formData, "reason").trim();
  if (suspend && reason.length < 5) return { fieldErrors: { reason: "Give a short reason (it is recorded)." } };
  await db.$transaction(async (tx) => {
    if (suspend) await suspendUser(tx, target.id, reason);
    else await tx.user.update({ where: { id: target.id }, data: { status: "ACTIVE", suspendedAt: null, suspensionReason: null } });
    await recordAudit({ actorId: staff.id, action: suspend ? "admin.user.suspend" : "admin.user.unsuspend", targetType: "User", targetId: target.id, metadata: { reason } }, tx);
  });
  revalidatePath("/admin/users");
  return { ok: true, message: suspend ? "Account suspended and signed out everywhere." : "Account reactivated." };
}

export async function setRoleAndTrustAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await getCurrentUser();
  if (!isAdmin(admin)) return { message: "Admins only." };
  const target = await db.user.findUnique({ where: { id: str(formData, "userId") }, select: { id: true, role: true, trustLevel: true } });
  if (!target || target.id === admin.id) return { message: "You can't change your own role here." };
  const role = str(formData, "role");
  const trust = Number(str(formData, "trustLevel"));
  if (!["USER", "MODERATOR", "ADMIN"].includes(role) || !Number.isInteger(trust) || trust < 0 || trust > 3) return { message: "Invalid role or trust level." };
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: target.id }, data: { role: role as "USER" | "MODERATOR" | "ADMIN", trustLevel: trust } });
    await recordAudit(
      { actorId: admin.id, action: "admin.user.update_access", targetType: "User", targetId: target.id, metadata: { from: { role: target.role, trust: target.trustLevel }, to: { role, trust } } },
      tx,
    );
  });
  revalidatePath("/admin/users");
  return { ok: true, message: "Saved." };
}

// ── Taxonomy (v1 §3, §17.1) and technology suggestions (D.2) ───

export async function suggestTechnologyAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user?.emailVerified) return { message: "Verify your email to suggest technologies." };
  const name = cleanTechnologyName(str(formData, "name"));
  if (!name) return { fieldErrors: { name: "Use 1–40 letters, numbers, spaces or . + # - /" } };
  const kind = str(formData, "kind") as TechnologyKind;
  if (!(kind in TechnologyKind)) return { fieldErrors: { kind: "Choose a kind." } };
  const limit = await consumeRateLimit(`tech-suggest:${user.id}`, 10, 24 * 3600);
  if (!limit.ok) return { message: `Too many suggestions today. Try again ${formatRetryAfter(limit.retryAfterSeconds)}.` };
  const slug = slugify(name);
  const existing = await db.technology.findUnique({ where: { slug }, select: { isApproved: true } });
  if (existing) return { ok: true, message: existing.isApproved ? `${name} already exists — search for it.` : `${name} is already waiting for approval.` };
  await db.technology.create({ data: { slug, name, kind, isApproved: false, suggestedById: user.id } });
  return { ok: true, message: `Thanks — ${name} will be available once a moderator approves it.` };
}

function slugify(name: string) {
  return name.toLowerCase().replace(/\+/g, "plus").replace(/#/g, "sharp").replace(/^\./, "dot").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "tech";
}

export async function reviewTechnologyAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const staff = await getCurrentUser();
  if (!isStaff(staff)) return { message: "Moderators only." };
  const tech = await db.technology.findUnique({ where: { id: str(formData, "technologyId") }, select: { id: true, name: true, isApproved: true, suggestedById: true, _count: { select: { problems: true, users: true } } } });
  if (!tech || tech.isApproved) return { message: "Nothing to review." };
  const approve = str(formData, "decision") === "approve";
  await db.$transaction(async (tx) => {
    if (approve) await tx.technology.update({ where: { id: tech.id }, data: { isApproved: true } });
    else await tx.technology.delete({ where: { id: tech.id } });
    await recordAudit({ actorId: staff.id, action: approve ? "taxonomy.technology.approve" : "taxonomy.technology.reject", targetType: "Technology", targetId: tech.id, metadata: { name: tech.name } }, tx);
  });
  if (tech.suggestedById) {
    after(() =>
      notify({
        userId: tech.suggestedById!,
        type: "taxonomy.suggestion",
        title: approve ? `${tech.name} was added` : `${tech.name} wasn't added`,
        body: approve ? `your suggested technology “${tech.name}” is now available to tag problems.` : `a moderator didn't add “${tech.name}”. It may already exist under another name.`,
        url: "/problems/new",
      }),
    );
  }
  revalidatePath("/admin/taxonomy");
  return { ok: true, message: approve ? `${tech.name} approved.` : `${tech.name} rejected.` };
}

export async function updateDomainAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await getCurrentUser();
  if (!isAdmin(admin)) return { message: "Admins only." };
  const id = str(formData, "domainId");
  const launchStatus = str(formData, "launchStatus");
  const isActive = str(formData, "isActive") === "on";
  if (!["FEATURED", "STANDARD", "EARLY_ACCESS"].includes(launchStatus)) return { message: "Invalid launch status." };
  await db.$transaction(async (tx) => {
    await tx.domain.update({ where: { id }, data: { launchStatus: launchStatus as "FEATURED" | "STANDARD" | "EARLY_ACCESS", isActive } });
    await recordAudit({ actorId: admin.id, action: "taxonomy.domain.update", targetType: "Domain", targetId: id, metadata: { launchStatus, isActive } }, tx);
  });
  revalidatePath("/admin/taxonomy");
  revalidatePath("/explore");
  return { ok: true, message: "Domain saved." };
}

export async function updateCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await getCurrentUser();
  if (!isAdmin(admin)) return { message: "Admins only." };
  const id = str(formData, "categoryId");
  const isActive = str(formData, "isActive") === "on";
  await db.$transaction(async (tx) => {
    await tx.category.update({ where: { id }, data: { isActive } });
    await recordAudit({ actorId: admin.id, action: "taxonomy.category.update", targetType: "Category", targetId: id, metadata: { isActive } }, tx);
  });
  revalidatePath("/admin/taxonomy");
  return { ok: true, message: "Problem type saved." };
}
