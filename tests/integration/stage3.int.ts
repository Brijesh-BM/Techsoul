import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { form, makeUser, unique, type User } from "./helpers";

vi.hoisted(() => {
  process.env.GITHUB_CLIENT_ID = "test-client";
  process.env.GITHUB_CLIENT_SECRET = "test-secret";
});
const session = vi.hoisted(() => ({ user: null as unknown, created: [] as string[] }));
vi.mock("@/modules/auth/dal", () => ({
  getCurrentUser: async () => session.user,
  requireVerifiedUser: async () => session.user,
  requireUser: async () => session.user,
}));
vi.mock("@/modules/auth/session", () => ({
  createSession: async (userId: string) => void session.created.push(userId),
  deleteSessionCookie: async () => {},
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": `10.${Math.random()}` }) }));

const { completeGithubSignup, createPendingSignup, resolveGithubSignIn } = await import("@/modules/auth/github");
const { GET: callback } = await import("@/app/api/auth/github/callback/route");
const { recordVerificationAction } = await import("@/modules/verification/actions");
const { addArtifactAction } = await import("@/modules/solutions/actions");
const { getSkillProfile } = await import("@/modules/skills/queries");
const { deleteAccount } = await import("@/modules/account/service");
const { searchProblems } = await import("@/modules/discovery/search");
const { parseExploreParams } = await import("@/modules/discovery/params");

const as = (user: User | null) => (session.user = user);
const identity = (email: string | null) => ({ githubId: unique(), login: `gh${unique()}`, name: "Octo Person", email });

afterEach(() => vi.unstubAllGlobals());

describe("GitHub sign-in", () => {
  it("links a verified account by email and recognises it next time", async () => {
    const user = await makeUser();
    const who = identity(user.email);
    expect(await resolveGithubSignIn(who, null)).toEqual({ kind: "login", userId: user.id });
    // Later logins follow the GitHub id, even if the GitHub email changed.
    expect(await resolveGithubSignIn({ ...who, email: null }, null)).toEqual({ kind: "login", userId: user.id });
  });

  it("never links to an account whose email was not verified", async () => {
    const user = await makeUser();
    await db.user.update({ where: { id: user.id }, data: { emailVerifiedAt: null } });
    expect(await resolveGithubSignIn(identity(user.email), null)).toEqual({ kind: "error", code: "password-first" });
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).githubId).toBeNull();
  });

  it("connects from Settings only once the email is verified", async () => {
    const user = await makeUser();
    await db.user.update({ where: { id: user.id }, data: { emailVerifiedAt: null } });
    expect(await resolveGithubSignIn(identity(null), user.id)).toEqual({ kind: "error", code: "verify-first" });
    await db.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
    expect(await resolveGithubSignIn(identity(null), user.id)).toEqual({ kind: "linked" });
  });

  it("refuses suspended accounts, missing emails and an identity already in use", async () => {
    const [owner, other] = await Promise.all([makeUser(), makeUser()]);
    const who = identity(owner.email);
    await resolveGithubSignIn(who, null);
    expect(await resolveGithubSignIn(who, other.id)).toEqual({ kind: "error", code: "taken" });
    expect(await resolveGithubSignIn(identity(null), null)).toEqual({ kind: "error", code: "no-email" });
    await db.user.update({ where: { id: owner.id }, data: { status: "SUSPENDED" } });
    expect(await resolveGithubSignIn(who, null)).toEqual({ kind: "error", code: "unavailable" });
  });

  it("creates a password-less account only after the confirmation step, once", async () => {
    const who = { ...identity(null), email: `${unique()}@example.test` };
    const outcome = await resolveGithubSignIn(who, null);
    expect(outcome.kind).toBe("signup");
    const token = await createPendingSignup(who);
    const username = `n${unique()}`;
    const result = await completeGithubSignup(token, { username, displayName: "Octo Person" });
    const user = await db.user.findUniqueOrThrow({ where: { id: (result as { userId: string }).userId } });
    expect(user).toMatchObject({ passwordSet: false, githubId: who.githubId, email: who.email });
    expect(user.emailVerifiedAt).not.toBeNull();
    expect(await completeGithubSignup(token, { username: `m${unique()}`, displayName: "Again" })).toEqual({ problem: "expired" });
  });

  const request = (state: string, cookie: string) =>
    new NextRequest(`http://localhost:3000/api/auth/github/callback?code=abc&state=${state}`, { headers: { cookie: `ts_github_state=${cookie}` } });

  it("rejects a callback whose state doesn't match this browser, without calling GitHub", async () => {
    as(null);
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const res = await callback(request("one", "two"));
    expect(res.headers.get("location")).toContain("/login?github=failed");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("logs in through the callback with the verified primary email", async () => {
    as(null);
    const user = await makeUser();
    const answers: Record<string, unknown> = {
      "https://github.com/login/oauth/access_token": { access_token: "t" },
      "https://api.github.com/user": { id: Date.now(), login: "octo", name: null },
      "https://api.github.com/user/emails": [
        { email: "someone-else@example.test", primary: false, verified: true },
        { email: user.email, primary: true, verified: true },
      ],
    };
    vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(answers[url])));
    const res = await callback(request("same", "same"));
    expect(res.headers.get("location")).toContain("/onboarding");
    expect(session.created).toContain(user.id);
  });
});

describe("verification and skills", () => {
  let creator: User, solver: User, stranger: User;
  let solutionId: string, versionId: string, domainName: string;

  beforeEach(async () => {
    [creator, solver, stranger] = await Promise.all([makeUser(), makeUser(), makeUser()]);
    const domain = await db.domain.findFirstOrThrow({ where: { slug: "software-engineering" } });
    domainName = domain.name;
    const category = await db.category.findFirstOrThrow();
    const problem = await db.problem.create({ data: { creatorId: creator.id, categoryId: category.id, domainId: domain.id, title: `Slow export ${unique()}`, status: "OPEN", publishedAt: new Date() } });
    const solution = await db.solution.create({
      data: {
        problemId: problem.id, solverId: solver.id, status: "SUBMITTED", firstSubmittedAt: new Date(),
        versions: { create: { number: 1, title: "Stream it", submittedAt: new Date() } },
      },
      include: { versions: true },
    });
    solutionId = solution.id;
    versionId = solution.versions[0].id;
  });

  const check = (extra: Record<string, string> = {}) =>
    recordVerificationAction(
      {},
      form({ solutionId, versionId, kind: "REPRODUCTION", outcome: "passed", method: "Ran the export with 50k rows and it finished.", environment: "", commitSha: "", ...extra }),
    );
  const count = () => db.verificationRecord.count({ where: { versionId } });

  it("keeps sealed solutions sealed and solvers out of their own", async () => {
    as(stranger);
    expect((await check()).ok).toBeFalsy();
    as(solver);
    expect((await check()).ok).toBeFalsy();
    expect(await count()).toBe(0);
  });

  it("lets others reproduce once published, but not record a commit test", async () => {
    await db.solution.update({ where: { id: solutionId }, data: { isPublished: true, status: "NOT_SELECTED" } });
    as(stranger);
    expect((await check({ kind: "CONTROLLED_TEST", commitSha: "a".repeat(40) })).ok).toBeFalsy();
    expect((await check()).ok).toBe(true);
    expect((await check({ outcome: "failed" })).ok).toBe(true); // replaces, never duplicates
    expect(await count()).toBe(1);
  });

  it("shows the highest level on the solver's skill profile once accepted", async () => {
    as(creator);
    expect((await check({ kind: "CONTROLLED_TEST" })).fieldErrors).toHaveProperty("commitSha");
    expect((await check({ kind: "CONTROLLED_TEST", commitSha: "b".repeat(40) })).ok).toBe(true);
    expect(await getSkillProfile(solver.id)).toEqual([]);
    await db.solution.update({ where: { id: solutionId }, data: { status: "ACCEPTED" } });
    expect(await getSkillProfile(solver.id)).toEqual([{ name: domainName, accepted: 1, contributions: 0, level: 4 }]);
  });

  it("records the commit and warns about changed tests when a pull request is linked", async () => {
    await db.solution.update({ where: { id: solutionId }, data: { status: "DRAFT", firstSubmittedAt: null } });
    await db.solutionVersion.update({ where: { id: versionId }, data: { submittedAt: null } });
    const sha = "c".repeat(40);
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("/check-runs")) return Response.json({ check_runs: [{ status: "completed", conclusion: "success" }] });
      if (url.includes("/files")) return Response.json([{ filename: "src/export.ts" }, { filename: "tests/export.test.ts" }]);
      return Response.json({ head: { sha }, changed_files: 2 });
    }));
    as(solver);
    expect((await addArtifactAction({}, form({ solutionId, source: "LINK", family: "CODE", label: "Fix", url: "https://github.com/acme/shop/pull/3" }))).ok).toBe(true);
    const artifact = await db.solutionArtifact.findFirstOrThrow({ where: { versionId } });
    expect(artifact.commitSha).toBe(sha);
    expect(artifact.githubSnapshot).toEqual({ checks: { passed: 1, failed: 0, pending: 0 }, sensitiveFiles: ["tests/export.test.ts"], filesTruncated: false });
  });

  it("forgets the GitHub identity when the account is deleted", async () => {
    await resolveGithubSignIn(identity(stranger.email), null);
    await deleteAccount(stranger.id);
    expect(await db.user.findUniqueOrThrow({ where: { id: stranger.id } })).toMatchObject({ githubId: null, githubLogin: null });
  });
});

describe("explore filters", () => {
  it("narrows to materials, a review promise and the viewer's skills", async () => {
    const [creator, viewer] = await Promise.all([makeUser(), makeUser()]);
    const [domain, category] = await Promise.all([
      db.domain.findFirstOrThrow({ where: { slug: "software-engineering" } }),
      db.category.findFirstOrThrow(),
    ]);
    const word = `flt${unique()}`;
    const post = (title: string, extra: { reviewWithinDays?: number; resources?: { create: { kind: "LOG"; label: string; url: string; order: number }[] } }) =>
      db.problem.create({
        data: { creatorId: creator.id, categoryId: category.id, domainId: domain.id, title: `${title} ${word}`, status: "OPEN", publishedAt: new Date(), ...extra },
      });
    await post("Bare", {});
    await post("Promised", { reviewWithinDays: 2 });
    await post("Equipped", { resources: { create: [{ kind: "LOG", label: "Log", url: "https://example.test/log", order: 0 }] } });
    const found = async (params: Record<string, string>, as: string | null = viewer.id) =>
      (await searchProblems(parseExploreParams({ q: word, ...params }), as)).items.map((p) => p.title.split(" ")[0]).sort();

    expect(await found({})).toEqual(["Bare", "Equipped", "Promised"]);
    expect(await found({ materials: "1" })).toEqual(["Equipped"]);
    expect(await found({ promise: "1" })).toEqual(["Promised"]);
    expect(await found({ mine: "1" })).toEqual([]);
    await db.userDomain.create({ data: { userId: viewer.id, domainId: domain.id, kind: "EXPERTISE" } });
    expect(await found({ mine: "1" })).toEqual(["Bare", "Equipped", "Promised"]);
    expect(await found({ mine: "1" }, creator.id)).toEqual([]); // never your own
  });
});
