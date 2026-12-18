import { expect, test, type Page } from "@playwright/test";
import { insertProblem, makeUser, runSql, signUpVerified } from "./support/helpers";
import { listSubjects } from "./support/mailpit";

test.setTimeout(240_000);

const run = `db${Date.now().toString(36)}`;
const CRITERIA = ["Root cause identified", "Fix verified"];

const unreadBadge = (page: Page) => page.getByRole("navigation", { name: "Main" }).getByLabel(/unread/);

async function runJobs(page: Page) {
  const res = await page.request.post("/api/internal/jobs", { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` } });
  expect(res.status()).toBe(200);
  return res.json();
}

test("notifications, scheduled jobs, reputation, dashboards and community", async ({ browser }) => {
  const ctx = async () => (await browser.newContext()).newPage();
  const [creator, solver, anon] = await Promise.all([ctx(), ctx(), ctx()]);
  const c = makeUser("dbc", "Carla Creator");
  const s = makeUser("dbs", "Sanjay Solver");
  let problemUrl = "";
  let solutionUrl = "";

  await test.step("fixtures", async () => {
    await signUpVerified(creator, c);
    await signUpVerified(solver, s);
    const id = await insertProblem({ creatorEmail: c.email, title: `Memory leak in websocket server ${run}`, domain: "software-engineering", type: "bug-error", help: "EXPLANATION", criteria: CRITERIA, tech: ["javascript"] });
    problemUrl = `/problems/${id}`;
  });

  await test.step("in-app notifications: joined, question with a mention (delivered once), unread badge, mark read", async () => {
    await solver.goto(problemUrl);
    const panel = solver.getByRole("region", { name: "Participation" });
    await panel.getByRole("button", { name: "Start working" }).click();
    await panel.getByRole("button", { name: "Start working" }).last().click();
    await expect(panel).toContainText("1 person working");

    await solver.goto(`${problemUrl}?tab=discussion`);
    await solver.getByRole("textbox", { name: "Your comment" }).fill(`Which Node version, @${c.username}?`);
    await solver.getByRole("button", { name: "Post" }).click();
    await expect(solver.getByRole("list", { name: "Discussion" }).getByText(/Which Node version/)).toBeVisible();

    await creator.goto("/home");
    await expect(unreadBadge(creator)).toHaveText("2");
    await creator.goto("/notifications");
    const list = creator.getByRole("list", { name: "Notifications" });
    await expect(list.getByText(/Someone started working on/)).toBeVisible();
    await expect(list.getByText(/New question on/)).toBeVisible();
    await expect(list.getByText(/You were mentioned/)).toHaveCount(0); // creator already told about the question
    await creator.getByRole("button", { name: "Mark all as read" }).click();
    await expect(creator.getByText("You're all caught up.")).toBeVisible();
    await expect(unreadBadge(creator)).toHaveCount(0);
  });

  await test.step("dashboards: home attention counters and My Problems review queue", async () => {
    await solver.goto(`${problemUrl}?tab=solutions`);
    await solver.getByRole("button", { name: "Submit a solution" }).click();
    await solver.locator("#title").fill("Unbounded listener map");
    await solver.locator("#summary").fill("Listeners were never removed on disconnect; a WeakMap and cleanup fix it.");
    await solver.locator("#explanation").fill("Each connection registered listeners in a global map that was never cleaned up. ".repeat(3));
    for (const i of [0, 1]) await solver.getByRole("radiogroup", { name: `Criterion ${i + 1}` }).getByText("Met", { exact: true }).click();
    await solver.getByText("No AI used", { exact: true }).click();
    await solver.locator('input[name="confirmTerms"]').check();
    await solver.getByRole("button", { name: "Submit solution" }).click();
    await expect(solver).toHaveURL(/\?submitted=1$/);
    solutionUrl = new URL(solver.url()).pathname;

    await creator.goto("/home");
    await expect(creator.getByRole("link", { name: /1\s*Solutions to review/ })).toBeVisible();
    await creator.goto("/my-problems");
    await expect(creator.getByRole("link", { name: "1 to review" })).toBeVisible();
  });

  await test.step("jobs: secret required; 3- and 7-day reminders once; stale after 30 days; awaiting badge; reactivate", async () => {
    const denied = await anon.request.post("/api/internal/jobs", { headers: { Authorization: "Bearer wrong" } });
    expect(denied.status()).toBe(401);

    const solutionId = solutionUrl.split("/").pop();
    await runSql(`UPDATE solutions SET "lastSubmittedAt" = now() - interval '31 days', "firstSubmittedAt" = now() - interval '31 days' WHERE id = $1`, [solutionId]);
    await runJobs(anon);
    const again = await runJobs(anon);
    expect(again.reviewReminders).toBe(0); // idempotent

    const reminders = await runSql(`SELECT count(*)::int AS n FROM notifications n JOIN users u ON u.id = n."userId" WHERE u.email = $1 AND n.type = 'review.reminder'`, [c.email]);
    expect(reminders[0].n).toBe(2);
    await expect.poll(async () => (await listSubjects(c.email)).includes("A solution has waited 7 days for your review")).toBe(true);

    await anon.goto(problemUrl);
    await expect(anon.getByText("Stale").first()).toBeVisible();
    await expect(anon.getByText("Awaiting creator response")).toBeVisible();
    await expect.poll(async () => (await listSubjects(s.email)).some((x) => x.includes("is marked stale"))).toBe(true);

    await creator.goto(problemUrl);
    await creator.getByRole("button", { name: "Reactivate" }).click();
    await expect(creator.getByText("Under review").first()).toBeVisible();
    await runJobs(anon);
    await creator.reload();
    await expect(creator.getByText("Under review").first()).toBeVisible(); // reactivation gives 30 more days
  });

  await test.step("accepting earns reputation, a tier, a badge and a portfolio entry; track record shows review speed", async () => {
    await creator.goto(solutionUrl);
    for (const [i] of CRITERIA.entries()) await creator.getByRole("radiogroup", { name: `Your assessment of criterion ${i + 1}` }).getByText("Met", { exact: true }).click();
    await creator.getByRole("button", { name: "Accept solution" }).click();
    await expect(creator.locator("header").getByText("Accepted")).toBeVisible();

    await anon.goto(`/u/${s.username}`);
    await expect(anon.getByText("Contributor", { exact: true })).toBeVisible(); // 100 points, needs 200 for Solver
    await expect(anon.getByRole("list", { name: "Badges" })).toContainText("First Solve");
    await expect(anon.getByText("Unbounded listener map")).toBeVisible();
    await expect(anon.getByText("Accepted solutions", { exact: true }).locator("..")).toContainText("1");

    await anon.goto(`/u/${c.username}`);
    await expect(anon.getByText(/Accepts 100% · replies in ~31 days/).first()).toBeVisible();
  });

  await test.step("community and about pages", async () => {
    await anon.goto("/community");
    await expect(anon.getByRole("heading", { name: /Recently resolved/ })).toBeVisible();
    await expect(anon.getByRole("link", { name: `Memory leak in websocket server ${run}` }).first()).toBeVisible();
    await expect(anon.getByRole("link", { name: "Sanjay Solver" }).first()).toBeVisible();
    await anon.goto("/about");
    await expect(anon.getByRole("heading", { name: "How it works" })).toBeVisible();
  });

  await test.step("email preference", async () => {
    await solver.goto("/settings");
    await solver.locator('input[name="emailNotifications"]').uncheck();
    await solver.getByRole("button", { name: "Save preference" }).click();
    await expect(solver.getByText(/Email notifications are off/)).toBeVisible();
    await solver.reload();
    await expect(solver.locator('input[name="emailNotifications"]')).not.toBeChecked();
  });
});
