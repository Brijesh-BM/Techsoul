import { expect, test } from "@playwright/test";
import { insertProblem, makeUser, signUpVerified } from "./support/helpers";

test.setTimeout(180_000);

const run = `s2${Date.now().toString(36)}`;
const TITLE = `Webhook retries create duplicate orders ${run}`;
const QUICK = `CSV export times out for large accounts ${run}`;

test("stage 2: quick problem, contributions, optional criteria and evidence", async ({ browser }) => {
  const ctx = async () => (await browser.newContext()).newPage();
  const [creator, solver] = await Promise.all([ctx(), ctx()]);
  const creatorUser = makeUser("s2owner", "Nina Owner");
  const solverUser = makeUser("s2solver", "Ravi Solver");
  let problemUrl = "";

  await test.step("fixtures", async () => {
    await signUpVerified(creator, creatorUser);
    await signUpVerified(solver, solverUser);
    const id = await insertProblem({
      creatorEmail: creatorUser.email, title: TITLE, domain: "software-engineering", type: "bug-error",
      help: "EXPLANATION", criteria: ["Replaying a webhook creates no second order"],
    });
    problemUrl = `/problems/${id}`;
  });

  await test.step("a quick problem is posted from one form", async () => {
    await creator.goto("/problems/new");
    await creator.getByRole("link", { name: "Ask a quick question" }).click();
    await creator.getByRole("button", { name: "Post problem" }).click();
    await expect(creator.getByText("Confirm the content guidelines and solution license terms.")).toBeVisible();
    await creator.locator("#title").fill(QUICK);
    await creator.locator("#categoryId").selectOption({ index: 1 });
    await creator.locator("#domainId").selectOption({ label: "Software Engineering" });
    await creator.locator("#description").fill("The export endpoint returns a gateway timeout for accounts with many thousands of rows, but works for small ones.");
    await creator.locator("#attempted").fill("Raised the proxy timeout and asked an AI assistant.");
    await creator.locator('input[name="confirmGuidelines"]').check();
    await creator.getByRole("button", { name: "Post problem" }).click();
    // This creator already has a published problem, so no moderation queue.
    await expect(creator).toHaveURL(/\/problems\/[^/]+\?published=1$/);
    await expect(creator.getByRole("heading", { name: QUICK })).toBeVisible();
  });

  await test.step("a contribution is shared and the creator marks it useful", async () => {
    await solver.goto(`${problemUrl}?tab=investigation`);
    await solver.locator("#contribution-kind").selectOption("ROOT_CAUSE");
    await solver.locator("#contribution-title").fill("The handler has no idempotency key");
    await solver.locator("#contribution-body").fill("Each retry inserts a new order because nothing records the delivery id.");
    await solver.getByRole("button", { name: "Share contribution" }).click();
    await expect(solver.getByRole("list", { name: "Contributions" })).toContainText("idempotency key");
    await expect(solver.getByRole("button", { name: "Mark useful" })).toHaveCount(0);

    await creator.goto(`${problemUrl}?tab=investigation`);
    await creator.getByRole("button", { name: "Mark useful" }).click();
    await expect(creator.getByText("Marked useful", { exact: true })).toBeVisible();
  });

  await test.step("the creator adds an optional criterion and a review promise", async () => {
    await creator.goto(`${problemUrl}/edit`);
    await creator.getByRole("button", { name: "Add criterion" }).click();
    await creator.getByLabel("Acceptance criterion 2", { exact: true }).fill("A load test with 100 replays passes");
    await creator.getByLabel("Criterion 2 is required or optional").selectOption("0");
    await creator.locator("#reviewWithinDays").selectOption("2");
    // The fixture skips some text fields the full checklist needs.
    for (const [id, text] of [
      ["summary", "Payment webhooks that are retried create a second order for the same purchase."],
      ["description", "The provider retries a webhook whenever our response is slow, and every retry inserts another order row for the customer."],
      ["expectedOutcome", "Retries are recognised and ignored."],
    ]) await creator.locator(`#${id}`).fill(text);
    await creator.locator("#estimatedEffort").selectOption("UNDER_2_HOURS");
    await creator.locator("#changeSummary").fill("Added a load test criterion");
    await creator.getByRole("button", { name: "Save changes" }).click();
    await expect(creator).toHaveURL(/updated=\d+$/);
    await expect(creator.getByText("(optional)", { exact: true })).toBeVisible();
    await expect(creator.getByRole("complementary", { name: "Problem facts" }).getByText("2 days", { exact: true })).toBeVisible();
  });

  await test.step("evidence is tied to a criterion and shown to the reviewer", async () => {
    await solver.goto(`${problemUrl}?tab=solutions`);
    await solver.getByRole("button", { name: "Submit a solution" }).click();
    await expect(solver).toHaveURL(/\/edit$/);
    const solutionUrl = new URL(solver.url()).pathname.replace(/\/edit$/, "");
    await solver.locator("#title").fill("Record delivery ids before inserting");
    await solver.locator("#summary").fill("A unique delivery id column makes a retried webhook a no-op instead of a new order.");
    await solver.locator("#explanation").fill("The handler now records each delivery id in the same transaction as the order. ".repeat(3));
    await solver.getByRole("tab", { name: "Add a link" }).click();
    await solver.locator("#artifact-url").fill("https://ci.example.test/runs/3");
    await solver.locator("#link-label").fill("Replay test run");
    await solver.getByRole("checkbox", { name: /Replaying a webhook/ }).check();
    await solver.getByRole("button", { name: "Add link" }).click();
    await expect(solver.getByRole("list", { name: "Artifacts" })).toContainText("Criterion 1");
    for (const [i, answer] of [[0, "Met"], [1, "Not met"]] as const) {
      await solver.getByRole("radiogroup", { name: `Criterion ${i + 1}` }).getByText(answer, { exact: true }).click();
    }
    await solver.getByText("AI-assisted", { exact: true }).click();
    await solver.locator('input[name="confirmTerms"]').check();
    await solver.getByRole("button", { name: "Submit solution" }).click();
    await expect(solver).toHaveURL(/\?submitted=1$/);

    await creator.goto(solutionUrl);
    await expect(creator.getByText("Evidence offered: Replay test run")).toBeVisible();
    for (const [i, answer] of [[1, "Met"], [2, "Not met"]] as const) {
      await creator.getByRole("radiogroup", { name: `Your assessment of criterion ${i}` }).getByText(answer, { exact: true }).click();
    }
    // Only the optional criterion is unmet, so no override is needed.
    await creator.getByRole("button", { name: "Accept solution" }).click();
    await expect(creator.getByText("Accepted solution", { exact: true })).toBeVisible();
  });
});
