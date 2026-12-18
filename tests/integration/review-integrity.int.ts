import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";

const session = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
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

const { addArtifactAction, saveSolutionAction, startSolutionAction } = await import("@/modules/solutions/actions");
const { withEditableVersion } = await import("@/modules/solutions/service");
const { appealAction, publishSolutionAction, respondAppealAction, reviewSolutionAction } = await import("@/modules/reviews/actions");
const { getAcceptedSolution, getComparison } = await import("@/modules/solutions/queries");
const { getReputationProfile } = await import("@/modules/reputation/queries");
const { findSimilarProblems, getProblemForViewer } = await import("@/modules/problems/queries");
const { authorizeDownload } = await import("@/modules/files/access");

const CRITERIA = ["The regression test passes", "Latency stays under 200 ms"];
const REASON = "The latency target no longer matters for this release.";
let seq = 0;
const unique = () => `${Date.now().toString(36)}${(seq++).toString(36)}`;

async function makeUser() {
  const id = unique();
  const user = await db.user.create({
    data: {
      email: `${id}@example.test`, username: `u_${id}`, usernameKey: `u_${id}`, passwordHash: "x", trustLevel: 2,
      emailVerifiedAt: new Date(), ageConfirmedAt: new Date(), termsAcceptedAt: new Date(), termsVersion: "test",
    },
  });
  return { ...user, emailVerified: true };
}
type User = Awaited<ReturnType<typeof makeUser>>;
const as = (user: User) => (session.user = user);

async function makeProblem(creator: User, title = "Intermittent timeout in the export service") {
  const [category, domain] = await Promise.all([db.category.findFirstOrThrow(), db.domain.findFirstOrThrow()]);
  return db.problem.create({
    data: {
      creatorId: creator.id, categoryId: category.id, domainId: domain.id, status: "OPEN", title, helpLevel: "EXPLANATION",
      publishedAt: new Date(), currentRevision: 1,
      criteria: { create: CRITERIA.map((text, order) => ({ text, order })) },
    },
  });
}

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

async function draft(solver: User, problemId: string) {
  as(solver);
  await expect(startSolutionAction(form({ problemId }))).rejects.toThrow(/REDIRECT .*\/edit/);
  return db.solution.findFirstOrThrow({ where: { problemId, solverId: solver.id } });
}

const submitForm = (solutionId: string) =>
  form({
    solutionId, intent: "submit", confirmTerms: "on", title: "Close the pooled connection",
    summary: "The export service leaked a pooled connection on every retry.",
    explanation: "The retry path acquired a new connection without releasing the old one. ".repeat(5),
    aiDisclosure: "NONE", licenseId: "MIT", "sc.0": "MET", "sc.1": "MET",
  });

/** Runs a submit and reports whether it went through (success ends in a redirect). */
const submit = (solutionId: string) =>
  saveSolutionAction({}, submitForm(solutionId)).then(
    () => false,
    (e: Error) => {
      if (!e.message.startsWith("REDIRECT")) throw e;
      return true;
    },
  );

async function submitted(creator: User) {
  const problem = await makeProblem(creator);
  const solver = await makeUser();
  const solution = await draft(solver, problem.id);
  expect(await submit(solution.id)).toBe(true);
  return { problem, solver, solution };
}

const review = (solutionId: string, decision: string, extra: Record<string, string> = {}) =>
  reviewSolutionAction({}, form({ solutionId, decision, "sc.0": "MET", "sc.1": "MET", feedback: "", ...extra }));

let creator: User;
beforeEach(async () => {
  creator = await makeUser();
});

describe("a submitted version never changes", () => {
  it("submits once when two tabs submit together", async () => {
    const problem = await makeProblem(creator);
    const solver = await makeUser();
    const solution = await draft(solver, problem.id);
    const results = await Promise.all([submit(solution.id), submit(solution.id)]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await db.solutionStatusEvent.count({ where: { solutionId: solution.id, to: "SUBMITTED" } })).toBe(1);
  });

  it("makes a second change wait for the first, then refuses it", async () => {
    const problem = await makeProblem(creator);
    const solver = await makeUser();
    const solution = await draft(solver, problem.id);
    let locked!: () => void;
    const started = new Promise<void>((resolve) => (locked = resolve));
    const first = withEditableVersion(solution.id, solver.id, async (tx, { version }) => {
      locked();
      await new Promise((resolve) => setTimeout(resolve, 300));
      await tx.solutionVersion.update({ where: { id: version.id }, data: { submittedAt: new Date() } });
      return "frozen";
    });
    await started;
    const second = withEditableVersion(solution.id, solver.id, async () => "changed");
    expect(await Promise.all([first, second])).toEqual(["frozen", null]);
  });

  it("refuses edits and artifacts after submission", async () => {
    const { solver, solution } = await submitted(creator);
    as(solver);
    const added = await addArtifactAction({}, form({ solutionId: solution.id, source: "LINK", family: "CODE", label: "Late link", url: "https://example.test/x" }));
    expect(added.ok).toBeFalsy();
    expect((await saveSolutionAction({}, form({ solutionId: solution.id, title: "Changed" }))).ok).toBeFalsy();
    const version = await db.solutionVersion.findFirstOrThrow({ where: { solutionId: solution.id }, include: { artifacts: true } });
    expect([version.title, version.artifacts.length]).toEqual(["Close the pooled connection", 0]);
  });
});

describe("acceptance", () => {
  it("refuses unmet criteria unless confirmed with a reason", async () => {
    const { solution } = await submitted(creator);
    as(creator);
    const refused = await review(solution.id, "ACCEPT", { "sc.1": "NOT_MET" });
    expect(Object.keys(refused.fieldErrors ?? {}).sort()).toEqual(["acceptUnmet", "feedback"]);
    expect((await db.solution.findUniqueOrThrow({ where: { id: solution.id } })).status).toBe("SUBMITTED");
    expect((await review(solution.id, "ACCEPT", { "sc.1": "NOT_MET", acceptUnmet: "on", feedback: REASON })).ok).toBe(true);
    expect((await db.solution.findUniqueOrThrow({ where: { id: solution.id } })).status).toBe("ACCEPTED");
  });

  it("holds an appeal reversal to the same rule", async () => {
    const { solver, solution } = await submitted(creator);
    as(creator);
    expect((await review(solution.id, "REJECT", { "sc.1": "NOT_MET", feedback: "Latency is still far above the target on the full data." })).ok).toBe(true);
    as(solver);
    expect((await appealAction({}, form({ solutionId: solution.id, reason: "The benchmark was run on a different machine." }))).ok).toBe(true);
    as(creator);
    const response = { solutionId: solution.id, outcome: "accept", response: REASON };
    expect((await respondAppealAction({}, form(response))).fieldErrors).toHaveProperty("acceptUnmet");
    expect((await respondAppealAction({}, form({ ...response, acceptUnmet: "on" }))).ok).toBe(true);
  });

  it("accepts only one solution when two are accepted together", async () => {
    const { problem, solution } = await submitted(creator);
    const other = await makeUser();
    const second = await draft(other, problem.id);
    expect(await submit(second.id)).toBe(true);
    as(creator);
    await Promise.allSettled([review(solution.id, "ACCEPT"), review(second.id, "ACCEPT")]);
    expect(await db.solution.count({ where: { problemId: problem.id, status: "ACCEPTED" } })).toBe(1);
  });
});

describe("content removed by moderation", () => {
  it("is no longer credited, compared or publishable", async () => {
    const { problem, solver, solution } = await submitted(creator);
    as(creator);
    await review(solution.id, "ACCEPT");
    expect((await getReputationProfile(solver.id)).portfolio).toHaveLength(1);
    await db.solution.update({ where: { id: solution.id }, data: { removedAt: new Date() } });
    expect((await getReputationProfile(solver.id)).portfolio).toHaveLength(0);
    expect(await getAcceptedSolution(problem.id, solution.id)).toBeNull();
    expect((await getComparison(problem.id, creator.id))?.solutions).toHaveLength(0);
    as(solver);
    expect((await publishSolutionAction({}, form({ solutionId: solution.id, publish: "1" }))).ok).toBeFalsy();
  });
});

describe("private problems", () => {
  it("stay hidden from pages, downloads and similar-problem search", async () => {
    const word = `zebra${unique()}`;
    const problem = await makeProblem(creator, `Crash in the ${word} pipeline`);
    const file = await db.fileObject.create({
      data: { key: `test/${unique()}`, originalName: "log.txt", extension: "txt", mimeType: "text/plain", size: 1, sha256: "x", ownerId: creator.id, scanStatus: "CLEAN" },
    });
    await db.problemResource.create({ data: { problemId: problem.id, kind: "LOG", label: "Log", fileId: file.id } });
    const stranger = await makeUser();
    expect((await findSimilarProblems(`${word} pipeline`)).map((p) => p.id)).toContain(problem.id);
    await db.problem.update({ where: { id: problem.id }, data: { visibility: "PRIVATE" } });
    expect((await findSimilarProblems(`${word} pipeline`)).map((p) => p.id)).not.toContain(problem.id);
    expect(await getProblemForViewer(problem.id, stranger as never)).toBeNull();
    expect(await authorizeDownload(file.id, stranger as never)).toEqual({ error: "not-found" });
    expect(await authorizeDownload(file.id, creator as never)).toHaveProperty("key");
  });
});
