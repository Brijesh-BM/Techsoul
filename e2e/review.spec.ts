import { expect, test, type Page } from "@playwright/test";
import { insertProblem, makeUser, signUpVerified } from "./support/helpers";
import { listSubjects } from "./support/mailpit";

test.setTimeout(300_000);

const run = `rv${Date.now().toString(36)}`;
const CRITERIA = ["Explains why the cache misses", "Gives a fix that keeps p95 under 200 ms"];

/** Submit a minimal valid solution (help level: explanation) through the UI. */
async function submitSolution(page: Page, problemUrl: string, title: string) {
  await page.goto(`${problemUrl}?tab=solutions`);
  await page.getByRole("button", { name: "Submit a solution" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await page.locator("#title").fill(title);
  await page.locator("#summary").fill(`${title} — a summary that is long enough for the card.`);
  await page.locator("#explanation").fill(`Line one of ${title}.\nThe cache key includes a timestamp, so every request misses.\n`.repeat(2));
  for (const i of [0, 1]) await page.getByRole("radiogroup", { name: `Criterion ${i + 1}` }).getByText("Met", { exact: true }).click();
  await page.getByText("No AI used", { exact: true }).click();
  await page.locator('input[name="confirmTerms"]').check();
  await page.getByRole("button", { name: /^Submit/ }).click();
  await expect(page).toHaveURL(/\?submitted=1$/);
  return new URL(page.url()).pathname;
}

async function score(page: Page, results: ("Met" | "Partially met" | "Not met")[]) {
  for (const [i, r] of results.entries()) {
    await page.getByRole("radiogroup", { name: `Your assessment of criterion ${i + 1}` }).getByText(r, { exact: true }).click();
  }
}

const status = (page: Page) => page.locator("header").getByText(/^(Submitted|Under review|Changes requested|Revised|Accepted|Rejected|Appealed|Not selected)$/).first();

test("review: changes, revision diff, reject + appeal, honorable mention, accept, publish, close/reopen", async ({ browser }) => {
  const ctx = async () => (await browser.newContext()).newPage();
  const [creator, s1, s2, s3, anon] = await Promise.all([ctx(), ctx(), ctx(), ctx(), ctx()]);
  const u = { creator: makeUser("rvc", "Rhea Creator"), s1: makeUser("rva", "Arjun One"), s2: makeUser("rvb", "Bea Two"), s3: makeUser("rvd", "Dev Three") };
  const sol: Record<"s1" | "s2" | "s3", string> = { s1: "", s2: "", s3: "" };
  let problemUrl = "";

  await test.step("fixtures and three submissions", async () => {
    await signUpVerified(creator, u.creator);
    await signUpVerified(s1, u.s1);
    await signUpVerified(s2, u.s2);
    await signUpVerified(s3, u.s3);
    const id = await insertProblem({ creatorEmail: u.creator.email, title: `Cache hit rate drops to zero ${run}`, domain: "software-engineering", type: "bug-error", help: "EXPLANATION", criteria: CRITERIA });
    problemUrl = `/problems/${id}`;
    sol.s1 = await submitSolution(s1, problemUrl, "Remove the timestamp from the key");
    sol.s2 = await submitSolution(s2, problemUrl, "Increase the cache size");
    sol.s3 = await submitSolution(s3, problemUrl, "Use request coalescing");
  });

  await test.step("opening a solution starts the review; request changes", async () => {
    await creator.goto(sol.s1);
    await expect(status(creator)).toHaveText("Under review");
    await creator.getByRole("button", { name: "Request changes" }).click();
    await expect(creator.getByText("Explain what should change.").first()).toBeVisible();
    await creator.locator("#feedback").fill("Please show the p95 after the fix — criterion 2 needs a number.");
    await creator.getByRole("button", { name: "Request changes" }).click();
    await expect(status(creator)).toHaveText("Changes requested");
    await expect.poll(async () => (await listSubjects(u.s1.email)).includes("Changes requested on your solution")).toBe(true);
  });

  await test.step("revision v2 with a change note; the creator sees what changed", async () => {
    await s1.goto(sol.s1);
    await s1.getByRole("button", { name: "Create revision" }).click();
    await expect(s1).toHaveURL(/\/edit$/);
    await expect(s1.getByText("The creator requested changes")).toBeVisible();
    await s1.locator("#explanation").fill(`Line one of Remove the timestamp from the key.\nThe key is now stable; p95 dropped to 140 ms in the load test.\n`.repeat(2));
    await s1.locator("#changeNote").fill("Added the p95 measurement after the fix.");
    await s1.locator('input[name="confirmTerms"]').check();
    await s1.getByRole("button", { name: "Submit version 2" }).click();
    await expect(s1).toHaveURL(/\?submitted=1$/);
    await expect(status(s1)).toHaveText("Revised");

    await creator.goto(sol.s1);
    await expect(creator.getByRole("heading", { name: "What changed since version 1" })).toBeVisible();
    await expect(creator.locator("pre").getByText(/p95 dropped to 140 ms/).first()).toBeVisible();
    await expect(creator.getByText("Added the p95 measurement after the fix.").first()).toBeVisible();
  });

  await test.step("reject needs a Not met criterion and 30+ characters; one appeal, upheld", async () => {
    await creator.goto(sol.s2);
    await score(creator, ["Met", "Met"]);
    await creator.locator("#feedback").fill("Bigger cache doesn't fix it.");
    await creator.getByRole("button", { name: "Reject" }).click();
    await expect(creator.getByText(/Mark at least one criterion as “Not met”/).first()).toBeVisible();
    await score(creator, ["Not met", "Not met"]);
    await creator.locator("#feedback").fill("A bigger cache doesn't address the key that changes on every request.");
    await creator.getByRole("button", { name: "Reject" }).click();
    await expect(status(creator)).toHaveText("Rejected");

    await s2.goto(sol.s2);
    await s2.locator("#reason").fill("With a bigger cache the hit rate recovered to 60% in my test, so criterion 1 is partly met.");
    await s2.getByRole("button", { name: "Send appeal" }).click();
    await expect(s2.getByText(/^Appeal: open/)).toBeVisible();
    await expect(status(s2)).toHaveText("Appealed");
    await creator.goto(sol.s2);
    await expect(creator.getByText("The solver appealed your rejection")).toBeVisible();
    await creator.locator("#response").fill("The recovery was due to warm-up, not the fix; the key still changes.");
    await creator.getByRole("button", { name: "Uphold rejection" }).click();
    await expect(status(creator)).toHaveText("Rejected");
    await s2.goto(sol.s2);
    await expect(s2.getByRole("button", { name: "Send appeal" })).toHaveCount(0); // only one appeal
  });

  await test.step("honorable mention and compare view", async () => {
    await creator.goto(sol.s3);
    await creator.getByRole("textbox", { name: "Honorable mention note" }).fill("Clever idea for bursts");
    await creator.getByRole("button", { name: "Give honorable mention" }).click();
    await expect(creator.getByRole("button", { name: "Remove honorable mention" })).toBeVisible();

    await creator.goto(`${problemUrl}?tab=solutions`);
    await creator.getByRole("link", { name: "Compare solutions side by side" }).click();
    await expect(creator.getByRole("columnheader")).toHaveCount(4);
    await expect(creator.getByText("Explains why the cache misses").first()).toBeVisible();
  });

  await test.step("accept: problem resolved, others not selected, license granted, emails", async () => {
    await creator.goto(sol.s1);
    await creator.getByRole("button", { name: "Accept solution" }).click();
    await expect(creator.getByText("Assess every criterion before accepting.").first()).toBeVisible();
    await score(creator, ["Met", "Met"]);
    await creator.getByRole("button", { name: "Accept solution" }).click();
    await expect(status(creator)).toHaveText("Accepted");
    await expect(creator.getByText(/License granted to the creator: MIT License/)).toBeVisible();

    await creator.goto(problemUrl);
    await expect(creator.getByText("Resolved").first()).toBeVisible();
    await expect(creator.getByRole("region", { name: "Accepted solution" })).toContainText("Remove the timestamp from the key");
    await s3.goto(sol.s3);
    await expect(status(s3)).toHaveText("Not selected");
    await expect(s3.getByText("Clever idea for bursts")).toBeVisible();
    await s2.goto(sol.s2);
    await expect(status(s2)).toHaveText("Rejected");
    await expect.poll(async () => (await listSubjects(u.s1.email)).some((s) => s.startsWith("Your solution was accepted"))).toBe(true);
    await expect.poll(async () => (await listSubjects(u.s3.email)).some((s) => s.includes("was resolved"))).toBe(true);
  });

  await test.step("public sees the accepted summary; full solution only after the solver publishes", async () => {
    await anon.goto(problemUrl);
    const banner = anon.getByRole("region", { name: "Accepted solution" });
    await expect(banner).toContainText("Remove the timestamp from the key — a summary");
    await expect(banner.getByRole("link", { name: "Remove the timestamp from the key" })).toHaveCount(0);
    await anon.goto(sol.s1);
    await expect(anon.getByText("Page not found")).toBeVisible();

    await s1.goto(sol.s1);
    await s1.getByRole("button", { name: "Publish my solution" }).click();
    await expect(s1.getByText(/Published — anyone can now read/)).toBeVisible();
    await anon.goto(sol.s1);
    await expect(anon.getByRole("heading", { name: "Remove the timestamp from the key" })).toBeVisible();
    await expect(anon.getByRole("heading", { name: "Reviews" })).toHaveCount(0); // review feedback stays private
  });

  await test.step("close with a reason, then reopen", async () => {
    const id = await insertProblem({ creatorEmail: u.creator.email, title: `Second problem to close ${run}`, domain: "software-engineering", type: "bug-error", help: "EXPLANATION", criteria: CRITERIA });
    const url = `/problems/${id}`;
    const s3sol = await submitSolution(s3, url, "Pending solution before closing");
    await creator.goto(url);
    await creator.getByText("Close this problem without accepting a solution").click();
    await creator.locator("#close-reason").selectOption("NO_LONGER_NEEDED");
    await creator.getByRole("button", { name: "Close problem" }).click();
    await expect(creator.getByText(/Closed on/)).toBeVisible();
    await expect(creator.getByText("No longer needed", { exact: true })).toBeVisible();
    await s3.goto(s3sol);
    await expect(status(s3)).toHaveText("Not selected");
    await creator.getByRole("button", { name: "Reopen problem" }).click();
    await expect(creator.getByText(/Closed on/)).toHaveCount(0);
    await anon.goto(`${url}?tab=activity`);
    await expect(anon.getByRole("list", { name: "Activity" })).toContainText("closed the problem (No longer needed)");
    await expect(anon.getByRole("list", { name: "Activity" })).toContainText("reopened the problem");
  });
});
