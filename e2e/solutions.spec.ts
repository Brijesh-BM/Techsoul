import { expect, test } from "@playwright/test";
import { insertProblem, makeUser, signUpVerified } from "./support/helpers";
import { listSubjects } from "./support/mailpit";

test.setTimeout(180_000);

const run = `so${Date.now().toString(36)}`;
const TITLE = `Nightly ETL job exceeds its 2-hour window ${run}`;

test("solutions: draft, artifacts, checklist, sealed submission", async ({ browser }) => {
  const ctx = async () => (await browser.newContext()).newPage();
  const [creator, solver, other] = await Promise.all([ctx(), ctx(), ctx()]);
  const creatorUser = makeUser("etlowner", "Esha Owner");
  const solverUser = makeUser("etlsolver", "Sam Solver");
  const otherUser = makeUser("etlother", "Omar Other");
  let problemUrl = "";
  let solutionUrl = "";

  await test.step("fixtures", async () => {
    await signUpVerified(creator, creatorUser);
    await signUpVerified(solver, solverUser);
    await signUpVerified(other, otherUser);
    const id = await insertProblem({
      creatorEmail: creatorUser.email, title: TITLE, domain: "data-engineering", type: "optimization",
      help: "TECHNICAL_SOLUTION", criteria: ["Job finishes in under 2 hours on the provided sample", "No change to output row counts"],
    });
    problemUrl = `/problems/${id}`;
  });

  await test.step("starting a solution opens a private draft and marks the solver as working", async () => {
    await solver.goto(`${problemUrl}?tab=solutions`);
    await solver.getByRole("button", { name: "Submit a solution" }).click();
    await expect(solver).toHaveURL(/\/solutions\/[^/]+\/edit$/);
    solutionUrl = new URL(solver.url()).pathname.replace(/\/edit$/, "");
    await expect(solver.getByRole("button", { name: "Submit solution" })).toBeDisabled();
  });

  await test.step("write the solution; autosave keeps the draft", async () => {
    await solver.locator("#title").fill("Partition pruning and batched upserts");
    await solver.locator("#summary").fill("The job scanned every partition; pruning plus batched upserts cut the runtime to 41 minutes.");
    await solver.locator("#explanation").fill("## Root cause\nThe incremental filter was applied after the join, so all partitions were scanned. ".repeat(2));
    await expect(solver.getByText("Draft saved")).toBeVisible({ timeout: 10_000 });
    await solver.reload();
    await expect(solver.locator("#title")).toHaveValue("Partition pruning and batched upserts");
  });

  await test.step("artifacts: code snippet, link, evidence upload; executables refused", async () => {
    await solver.getByRole("tab", { name: "Paste code" }).click();
    await solver.locator("#artifact-snippet").fill("SELECT * FROM events WHERE day >= :since -- prune first\n");
    await solver.locator("#artifact-language").fill("sql");
    await solver.locator("#snippet-label").fill("Pruned source query");
    await solver.getByRole("button", { name: "Add code" }).click();
    await expect(solver.getByRole("list", { name: "Artifacts" })).toContainText("Pruned source query");

    await solver.getByRole("tab", { name: "Add a link" }).click();
    await solver.locator("#artifact-url").fill("https://github.com/example/etl-fix/pull/7");
    await solver.locator("#link-label").fill("Pull request");
    await solver.getByRole("button", { name: "Add link" }).click();
    await expect(solver.getByRole("list", { name: "Artifacts" })).toContainText("Pull request");

    await solver.getByRole("tab", { name: "Upload a file" }).click();
    await solver.locator("#artifact-file").setInputFiles({ name: "fix.sh", mimeType: "text/plain", buffer: Buffer.from([0x4d, 0x5a, 0x90, 0]) });
    await solver.getByRole("button", { name: "Upload", exact: true }).click();
    await expect(solver.getByText("Executable files and installers can't be uploaded.")).toBeVisible();

    await solver.locator("#artifact-file").setInputFiles({ name: "benchmark.log", mimeType: "text/plain", buffer: Buffer.from("run 1: 41m12s\nrun 2: 40m58s\n") });
    await solver.locator("#upload-family").selectOption("MEDIA_EVIDENCE");
    await solver.locator("#upload-label").fill("Benchmark runs");
    await solver.locator('form:has(#artifact-file) input[name="isEvidence"]').check();
    await solver.getByRole("button", { name: "Upload", exact: true }).click();
    await expect(solver.getByRole("list", { name: "Artifacts" })).toContainText("Benchmark runs");
    await expect(solver.getByRole("list", { name: "Artifacts" }).getByText("Evidence", { exact: true })).toBeVisible();
  });

  await test.step("self-check, AI disclosure, license and confirmation unlock submitting", async () => {
    const checklist = solver.getByRole("list", { name: "Submission checklist" });
    await expect(checklist.getByLabel("Missing")).not.toHaveCount(0);
    for (const i of [0, 1]) await solver.getByRole("radiogroup", { name: `Criterion ${i + 1}` }).getByText("Met", { exact: true }).click();
    await solver.locator('input[name="scn.0"]').fill("41 minutes on the sample");
    await solver.getByText("AI-assisted", { exact: true }).click();
    await expect(solver.locator("#licenseId")).toHaveValue("MIT");
    await expect(checklist.getByLabel("Missing")).toHaveCount(0);

    await solver.getByRole("button", { name: "Submit solution" }).click();
    await expect(solver.getByText("Confirm the license and submission terms.")).toBeVisible();
    await solver.locator('input[name="confirmTerms"]').check();
    await solver.getByRole("button", { name: "Submit solution" }).click();
    await expect(solver).toHaveURL(/\?submitted=1$/);
    await expect(solver.getByText("Submitted", { exact: true }).first()).toBeVisible();
    await expect(solver.getByText(/submitted .* against requirement revision 1/)).toBeVisible();
  });

  await test.step("the problem moves to Under review and the creator is emailed", async () => {
    await creator.goto(problemUrl);
    await expect(creator.getByText("Under review").first()).toBeVisible();
    await expect.poll(async () => (await listSubjects(creatorUser.email)).some((s) => s.startsWith("New solution for"))).toBe(true);
  });

  await test.step("sealed: other users see only a stub; the creator can open and download", async () => {
    await other.goto(`${problemUrl}?tab=solutions`);
    const card = other.getByRole("list", { name: "Solutions" }).getByRole("listitem").first();
    await expect(card).toContainText("Partition pruning and batched upserts");
    await expect(card).toContainText("Sealed until the creator decides");
    await expect(card.getByRole("link", { name: "Partition pruning and batched upserts" })).toHaveCount(0);
    await other.goto(solutionUrl);
    await expect(other.getByText("Page not found")).toBeVisible();

    await creator.goto(`${problemUrl}?tab=solutions`);
    await expect(creator.getByText("self-check: 2/2 met")).toBeVisible();
    await creator.getByRole("link", { name: "Partition pruning and batched upserts" }).click();
    await expect(creator.getByRole("heading", { name: "Partition pruning and batched upserts" })).toBeVisible();
    await expect(creator.getByText("41 minutes on the sample", { exact: true })).toBeVisible();
    await expect(creator.getByRole("heading", { name: "Your review" })).toBeVisible(); // Phase 6 panel
    await expect(creator.getByText("MIT License", { exact: true })).toBeVisible();
    const href = await creator.getByRole("link", { name: "Download" }).getAttribute("href");
    expect((await creator.request.get(href!, { maxRedirects: 0 })).status()).toBe(303);
    expect((await other.request.get(href!, { maxRedirects: 0 })).status()).toBe(404);
  });

  await test.step("withdraw: the solver can step back before acceptance", async () => {
    await solver.goto(solutionUrl);
    solver.once("dialog", (d) => d.accept());
    await solver.getByRole("button", { name: "Withdraw solution" }).click();
    await expect(solver.getByText("Withdrawn", { exact: true }).first()).toBeVisible();
    await expect(solver.getByRole("list", { name: "Status history" })).toContainText("Withdrawn");
    await solver.goto("/my-solutions");
    await expect(solver.getByRole("heading", { name: /Finished/ })).toBeVisible();
  });
});
