import { expect, test } from "@playwright/test";
import { insertProblem, makeUser, signUpVerified } from "./support/helpers";

test.setTimeout(180_000);

const run = `s3${Date.now().toString(36)}`;
const TITLE = `Search index rebuild blocks writes ${run}`;

test("stage 3: a checked solution raises its level and shows on the profile", async ({ browser }) => {
  const ctx = async () => (await browser.newContext()).newPage();
  const [creator, solver] = await Promise.all([ctx(), ctx()]);
  const creatorUser = makeUser("s3owner", "Meera Owner");
  const solverUser = makeUser("s3solver", "Arun Solver");
  let problemUrl = "";
  let solutionUrl = "";

  await test.step("fixtures", async () => {
    await signUpVerified(creator, creatorUser);
    await signUpVerified(solver, solverUser);
    const id = await insertProblem({
      creatorEmail: creatorUser.email, title: TITLE, domain: "software-engineering", type: "bug-error",
      help: "EXPLANATION", criteria: ["Writes continue while the index rebuilds"],
    });
    problemUrl = `/problems/${id}`;
  });

  await test.step("an unreadable issue link explains itself", async () => {
    await creator.goto("/problems/new/quick");
    await creator.locator("#issue").fill("https://example.test/issues/1");
    await creator.getByRole("button", { name: "Import" }).click();
    await expect(creator.getByText("Paste a link like https://github.com/owner/repo/issues/123.")).toBeVisible();
  });

  await test.step("a solution is submitted and accepted", async () => {
    await solver.goto(`${problemUrl}?tab=solutions`);
    await solver.getByRole("button", { name: "Submit a solution" }).click();
    await expect(solver).toHaveURL(/\/edit$/);
    solutionUrl = new URL(solver.url()).pathname.replace(/\/edit$/, "");
    await solver.locator("#title").fill("Build the index beside the old one");
    await solver.locator("#summary").fill("Create the new index concurrently and swap it in, so writes are never blocked.");
    await solver.locator("#explanation").fill("The rebuild now creates the index concurrently and renames it when ready. ".repeat(3));
    await solver.getByRole("radiogroup", { name: "Criterion 1" }).getByText("Met", { exact: true }).click();
    await solver.getByText("AI-assisted", { exact: true }).click();
    await solver.locator('input[name="confirmTerms"]').check();
    await solver.getByRole("button", { name: "Submit solution" }).click();
    await expect(solver).toHaveURL(/\?submitted=1$/);
    await expect(solver.getByText("Level 0: Submitted")).toBeVisible();
    await expect(solver.getByRole("button", { name: "Record a check" })).toHaveCount(0);

    await creator.goto(solutionUrl);
    await creator.getByRole("radiogroup", { name: "Your assessment of criterion 1" }).getByText("Met", { exact: true }).click();
    await creator.getByRole("button", { name: "Accept solution" }).click();
    await expect(creator.getByText("Level 2: Creator reviewed")).toBeVisible();
  });

  await test.step("the creator records a commit test", async () => {
    await creator.getByRole("button", { name: "Record a check" }).click();
    await creator.locator("#v-kind").selectOption("CONTROLLED_TEST");
    await creator.locator("#v-outcome").selectOption("passed");
    await creator.locator("#v-method").fill("Rebuilt the index on a copy of production while inserting rows.");
    await creator.getByRole("button", { name: "Save check" }).click();
    await expect(creator.getByText("A controlled test names the commit that was tested.")).toBeVisible();
    await creator.locator("#v-sha").fill("a1b2c3d4e5".repeat(4));
    await creator.getByRole("button", { name: "Save check" }).click();
    await expect(creator.getByText("Level 4: Verified")).toBeVisible();
  });

  await test.step("the profile shows the skill with its level", async () => {
    await solver.goto(`/u/${solverUser.username}`);
    const skills = solver.getByRole("region", { name: "Demonstrated skills" });
    await expect(skills).toContainText("Software Engineering");
    await expect(skills).toContainText("1 accepted solution");
    await expect(skills).toContainText("Verified");
  });
});
