import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { form, makeUser, redirected, unique, type User } from "./helpers";

const session = vi.hoisted(() => ({ user: null as unknown }));
vi.mock("@/modules/auth/dal", () => ({
  getCurrentUser: async () => session.user,
  requireVerifiedUser: async () => session.user,
  requireUser: async () => session.user,
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

const { createQuickProblemAction, updateLiveProblemAction } = await import("@/modules/problems/actions");
const { addArtifactAction, saveSolutionAction, startSolutionAction } = await import("@/modules/solutions/actions");
const { reviewSolutionAction } = await import("@/modules/reviews/actions");
const { addContributionAction, markContributionUsefulAction } = await import("@/modules/contributions/actions");
const { listContributions } = await import("@/modules/contributions/queries");
const { reputationOf } = await import("@/modules/reputation/queries");

const as = (user: User) => (session.user = user);
let creator: User;
let solver: User;

/** A published quick problem, created through the real action (first post goes to moderation). */
async function quickProblem(extra: Record<string, string> = {}) {
  as(creator);
  const [category, domain] = await Promise.all([
    db.category.findFirstOrThrow({ where: { slug: { not: "cybersecurity" } } }),
    db.domain.findFirstOrThrow({ where: { slug: "software-engineering" } }),
  ]);
  const title = `Export request times out after 30 seconds ${unique()}`;
  const result = createQuickProblemAction(
    {},
    form({
      confirmGuidelines: "on",
      title,
      categoryId: category.id,
      domainId: domain.id,
      estimatedEffort: "UNDER_2_HOURS",
      description: "The CSV export endpoint returns a gateway timeout for accounts with more than a few thousand rows, but works locally.",
      attempted: "Raised the proxy timeout and asked an AI assistant.",
      ...extra,
    }),
  );
  const url = await redirected(result);
  const problem = await db.problem.findFirstOrThrow({ where: { title }, include: { criteria: true, resources: true } });
  await db.problem.update({ where: { id: problem.id }, data: { status: "OPEN", publishedAt: new Date(), currentRevision: 1 } });
  return { problem, url };
}

async function solve(problemId: string, criteria: number, extraArtifact?: { criterionIds: string[] }) {
  as(solver);
  await redirected(startSolutionAction(form({ problemId })));
  const solution = await db.solution.findFirstOrThrow({ where: { problemId, solverId: solver.id } });
  if (extraArtifact) {
    const added = await addArtifactAction({}, form({ solutionId: solution.id, source: "LINK", family: "CODE", label: "Passing run", url: "https://example.test/run", ...extraArtifact }));
    expect(added.ok).toBe(true);
  }
  const checks = Object.fromEntries(Array.from({ length: criteria }, (_, i) => [`sc.${i}`, "MET"]));
  const url = await redirected(
    saveSolutionAction(
      {},
      form({
        solutionId: solution.id, intent: "submit", confirmTerms: "on", title: "Stream the export",
        summary: "Stream rows to the client instead of building the file in memory.",
        explanation: "The handler loaded every row before writing the response, so large accounts hit the gateway limit. ".repeat(4),
        aiDisclosure: "NONE", licenseId: "MIT", ...checks,
      }),
    ),
  );
  expect(url).toContain("submitted=1");
  return solution;
}

/** Edits a live problem, keeping everything but the given criteria. */
async function editCriteria(problemId: string, criteria: { id: string; text: string; required: boolean }[]) {
  as(creator);
  const p = await db.problem.findUniqueOrThrow({ where: { id: problemId } });
  return redirected(
    updateLiveProblemAction(
      {},
      form({
        problemId, title: p.title, summary: p.summary, description: p.description, currentBehavior: p.currentBehavior,
        expectedBehavior: p.expectedBehavior, attempted: p.attempted, constraints: "", difficulty: "",
        estimatedEffort: p.estimatedEffort!, expectedOutcome: p.expectedOutcome, helpLevel: p.helpLevel!, deadline: "",
        criteria: criteria.map((c) => c.text), criterionId: criteria.map((c) => c.id),
        criterionRequired: criteria.map((c) => (c.required ? "1" : "0")), changeSummary: "Reworded the acceptance criteria",
      }),
    ),
  );
}

beforeEach(async () => {
  [creator, solver] = await Promise.all([makeUser(), makeUser()]);
});

describe("quick problems", () => {
  it("are created from one form with an explanation-only request", async () => {
    const { problem, url } = await quickProblem({ codeUrl: "https://github.com/example/app" });
    expect(url).toContain(problem.id);
    expect(problem).toMatchObject({ isQuick: true, helpLevel: "EXPLANATION" });
    expect(problem.summary.length).toBeGreaterThan(30);
    expect([problem.criteria.length, problem.resources.length]).toEqual([1, 1]);
  });

  it("save nothing when required details are missing", async () => {
    const before = await db.problem.count({ where: { creatorId: creator.id } });
    as(creator);
    const [category, domain] = await Promise.all([db.category.findFirstOrThrow(), db.domain.findFirstOrThrow({ where: { slug: "software-engineering" } })]);
    const result = await createQuickProblemAction({}, form({ confirmGuidelines: "on", title: "Too short", categoryId: category.id, domainId: domain.id, description: "Broken." }));
    expect(result.ok).toBeFalsy();
    expect(await db.problem.count({ where: { creatorId: creator.id } })).toBe(before);
  });
});

describe("criteria and evidence", () => {
  it("keeps a criterion's id when it is reworded, and lets an optional one go unmet", async () => {
    const { problem } = await quickProblem();
    const [first] = problem.criteria;
    await editCriteria(problem.id, [
      { id: first.id, text: "The answer names the root cause and a fix.", required: true },
      { id: "", text: "A benchmark shows the improvement.", required: false },
    ]);
    const criteria = await db.acceptanceCriterion.findMany({ where: { problemId: problem.id }, orderBy: { order: "asc" } });
    expect(criteria.map((c) => [c.id === first.id, c.required])).toEqual([[true, true], [false, false]]);

    const solution = await solve(problem.id, 2, { criterionIds: [criteria[0].id, "not-a-criterion"] });
    const artifact = await db.solutionArtifact.findFirstOrThrow({ where: { version: { solutionId: solution.id } } });
    expect([artifact.isEvidence, artifact.criterionIds]).toEqual([true, [criteria[0].id]]);

    as(creator);
    const accepted = await reviewSolutionAction({}, form({ solutionId: solution.id, decision: "ACCEPT", "sc.0": "MET", "sc.1": "NOT_MET", feedback: "" }));
    expect(accepted.ok).toBe(true);
    const scored = await db.criterionAssessment.findMany({ where: { by: "CREATOR", version: { solutionId: solution.id } }, orderBy: { criterionIndex: "asc" } });
    expect(scored.map((a) => a.criterionId)).toEqual(criteria.map((c) => c.id));
  });
});

describe("contributions", () => {
  const contribution = (problemId: string, n = 0) =>
    form({
      problemId, kind: "ROOT_CAUSE", title: `The handler buffers every row ${n}`, url: "",
      body: "The export builds the whole file in memory before writing the first byte of the response.",
    });
  const mark = (contributionId: string) => markContributionUsefulAction({}, form({ contributionId }));

  it("are rewarded once, only when the creator marks someone else's", async () => {
    const { problem } = await quickProblem();
    as(solver);
    expect((await addContributionAction({}, contribution(problem.id))).ok).toBe(true);
    const [c] = await listContributions(problem.id);
    expect((await mark(c.id)).ok).toBeFalsy(); // the author can't mark their own
    as(creator);
    expect((await mark(c.id)).ok).toBe(true);
    expect((await mark(c.id)).ok).toBeFalsy();
    expect(await reputationOf(solver.id)).toBe(15);
  });

  it("stop paying after five from the same creator, and disappear when removed", async () => {
    const { problem } = await quickProblem();
    as(solver);
    for (let n = 0; n < 6; n++) expect((await addContributionAction({}, contribution(problem.id, n))).ok).toBe(true);
    const items = await listContributions(problem.id);
    as(creator);
    for (const c of items) expect((await mark(c.id)).ok).toBe(true);
    expect(await reputationOf(solver.id)).toBe(75);
    await db.contribution.update({ where: { id: items[0].id }, data: { removedAt: new Date() } });
    expect(await listContributions(problem.id)).toHaveLength(5);
  });

  it("refuse pasted secrets", async () => {
    const { problem } = await quickProblem();
    as(solver);
    const data = contribution(problem.id);
    data.set("body", "Reproduce with AWS_SECRET_ACCESS_KEY=AKIAIOSFODNN7EXAMPLE and run the export twice.");
    expect((await addContributionAction({}, data)).fieldErrors).toHaveProperty("body");
    expect(await listContributions(problem.id)).toHaveLength(0);
  });
});
