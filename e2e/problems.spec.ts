import { expect, test, type Page } from "@playwright/test";
import { clearRateLimits, makeUser, setRole, signUpVerified, userId } from "./support/helpers";
import { waitForEmailLink } from "./support/mailpit";

test.setTimeout(240_000);

const run = Date.now().toString(36);
const TITLE = `Solder bridge detection misses small defects ${run}`;

async function continueTo(page: Page, step: number) {
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(new RegExp(`/edit\\?step=${step}$`));
}

test("post a problem → first-post moderation → public → edit with revision", async ({ browser }) => {
  const creatorCtx = await browser.newContext();
  const modCtx = await browser.newContext();
  const anonCtx = await browser.newContext();
  const creator = await creatorCtx.newPage();
  const mod = await modCtx.newPage();
  const anon = await anonCtx.newPage();

  const creatorUser = makeUser("creator", "Ravi Creator");
  const modUser = makeUser("mod", "Mona Moderator");
  let problemUrl = "";

  await test.step("accounts", async () => {
    await signUpVerified(creator, creatorUser);
    await signUpVerified(mod, modUser);
    await setRole(modUser.email, "MODERATOR");
  });

  await test.step("step 1: type, suggested domain, technologies", async () => {
    await creator.goto("/problems/new");
    await creator.locator("label").filter({ hasText: "Model, dataset, training" }).click();
    // The AI/ML type suggests the AI & Machine Learning domain.
    await expect(creator.getByRole("radio", { name: "AI & Machine Learning" })).toBeChecked();
    await creator.getByPlaceholder(/Search technologies/).fill("Python");
    await creator.getByRole("button", { name: "Python", exact: true }).click();
    await creator.getByRole("button", { name: "Continue" }).click();
    await expect(creator).toHaveURL(/\/problems\/[^/]+\/edit\?step=2$/);
    problemUrl = new URL(creator.url()).pathname.replace(/\/edit$/, "");
  });

  await test.step("step 2: describe (autosaved)", async () => {
    await creator.locator("#title").fill(TITLE);
    await creator.locator("#summary").fill("YOLOv8n finds large PCB defects but misses solder bridges under 2 mm on our dataset.");
    await creator.locator("#description").fill(
      "We inspect PCBs on a conveyor with a 12 MP camera. **Small solder bridges** are missed.\n\n" +
        "<script>alert('xss')</script>\n\n[bad link](javascript:alert(1)) and [docs](https://docs.ultralytics.com)\n\n" +
        "Training runs on 4,000 labelled images with standard augmentation and 300 epochs.",
    );
    await creator.locator("#currentBehavior").fill("Recall for solder bridges is 0.41 on validation.");
    await creator.locator("#expectedBehavior").fill("Recall for solder bridges of at least 0.80.");
    await creator.locator("#attempted").fill("Higher input resolution (1280), mosaic off, and asked ChatGPT for augmentation ideas.");
    await creator.locator("#constraints").fill("Must run on a Jetson Orin Nano. Our old config had API_KEY=abcd1234efgh5678 in it.");
    await creator.locator("#estimatedEffort").selectOption("ONE_TO_THREE_DAYS");
    // Autosave kicks in a few seconds after typing stops.
    await expect(creator.getByText("Draft saved")).toBeVisible({ timeout: 10_000 });
    await continueTo(creator, 3);
  });

  await test.step("step 3: domain template fields", async () => {
    await creator.locator("#t-model").fill("YOLOv8n");
    await creator.locator("#t-dataset").fill("4,000 PCB images, 6 defect classes, 80/20 split");
    await creator.locator("#t-currentMetrics").fill("Recall (bridge) = 0.41");
    await creator.locator("#t-targetMetrics").fill("Recall (bridge) ≥ 0.80");
    await continueTo(creator, 4);
  });

  await test.step("step 4: outcome, criteria, help level, resources", async () => {
    await creator.locator("#expectedOutcome").fill("A training recipe that detects solder bridges reliably on our hardware.");
    await creator.locator('input[name="criteria"]').first().fill("Recall ≥ 0.80 on the provided validation set");
    await creator.getByRole("button", { name: "Add criterion" }).click();
    await creator.locator('input[name="criteria"]').nth(1).fill("Runs at ≥ 15 FPS on Jetson Orin Nano");
    await creator.locator("label").filter({ hasText: "Receive corrected code" }).click();

    // A renamed executable is refused…
    await creator.locator("#resource-file").setInputFiles({ name: "train.log", mimeType: "text/plain", buffer: Buffer.from([0x4d, 0x5a, 0x90, 0, 3, 0]) });
    await creator.getByRole("button", { name: "Upload", exact: true }).click();
    await expect(creator.getByText("Executable files and installers can't be uploaded.")).toBeVisible();
    // …a real log is accepted.
    await creator.locator("#resource-file").setInputFiles({ name: "train.log", mimeType: "text/plain", buffer: Buffer.from("epoch 300: recall=0.41\n") });
    await creator.locator("#resource-file-label").fill("Training log");
    await creator.getByRole("button", { name: "Upload", exact: true }).click();
    await expect(creator.getByText("train.log (23 B)")).toBeVisible();

    await creator.locator("#resource-url").fill("https://github.com/example/pcb-defects");
    await creator.locator("#resource-link-label").fill("Dataset sample repo");
    await creator.getByRole("button", { name: "Add link" }).click();
    await expect(creator.getByText("https://github.com/example/pcb-defects")).toBeVisible();
    await continueTo(creator, 5);
  });

  await test.step("step 5: checklist, secret warning, safe preview, submit for review", async () => {
    await expect(creator.getByText("This might contain a password, key or token")).toBeVisible();
    await expect(creator.getByText(/Constraints \(password or secret assignment\)/)).toBeVisible();
    // Markdown is rendered without raw HTML and without javascript: links.
    await expect(creator.locator("article script")).toHaveCount(0);
    await expect(creator.locator('article a[href^="javascript"]')).toHaveCount(0);
    await expect(creator.locator('article a[href="https://docs.ultralytics.com"]')).toHaveAttribute("rel", /nofollow/);

    await creator.getByRole("button", { name: "Submit for review" }).click();
    await expect(creator.getByText("Confirm the content guidelines")).toBeVisible();
    await creator.locator('input[name="confirmGuidelines"]').check();
    await creator.getByRole("button", { name: "Submit for review" }).click();
    await expect(creator).toHaveURL(/\?submitted=1$/);
    await expect(creator.getByText("Submitted for review")).toBeVisible();
  });

  await test.step("pending problems are hidden from the public", async () => {
    // The page streams, so the status is sent before the visibility check; what matters is
    // that nothing of the problem reaches the visitor and the not-found page is shown.
    const res = await anon.goto(problemUrl);
    await expect(anon.getByText("Page not found")).toBeVisible();
    expect(await res!.text()).not.toContain("Solder bridge detection");
    await expect(anon.locator('head meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  await test.step("moderator returns it with feedback", async () => {
    await mod.goto("/moderation");
    await mod.getByRole("link", { name: TITLE }).click();
    await mod.getByRole("button", { name: "Return for clarification" }).click();
    await expect(mod.getByText("Add specific suggestions for this problem.")).toBeVisible();
    await mod.locator("#note").fill("Thanks for posting! Please add the image resolution used for training and a few example images of missed bridges.");
    await mod.getByRole("button", { name: "Return for clarification" }).click();
    await expect(mod).toHaveURL(/\/moderation\?done=return$/);
  });

  await test.step("creator sees the feedback, publishes again", async () => {
    const link = await waitForEmailLink(creatorUser.email, /few changes/i, "/problems/");
    await creator.goto(link);
    await expect(creator.getByText("A moderator asked for a few changes")).toBeVisible();
    await creator.locator('input[name="confirmGuidelines"]').check();
    await creator.getByRole("button", { name: "Submit for review" }).click();
    await expect(creator).toHaveURL(/\?submitted=1$/);
  });

  await test.step("moderator approves → public, creator emailed", async () => {
    await mod.goto(problemUrl);
    await mod.getByRole("button", { name: "Approve and publish" }).click();
    await expect(mod).toHaveURL(/\/moderation\?done=approve$/);
    await waitForEmailLink(creatorUser.email, /is live/i, "/problems/");

    await anon.goto(problemUrl);
    await expect(anon.getByRole("heading", { name: TITLE })).toBeVisible();
    await expect(anon.getByText("Open", { exact: true }).first()).toBeVisible();
    // Signed-out visitors see the resource but can't download it (E.6).
    await expect(anon.getByRole("tabpanel", { name: "Overview" }).getByText("Training log")).toBeVisible();
    await expect(anon.getByRole("link", { name: "Download" })).toHaveCount(0);
  });

  await test.step("verified users download through a short-lived signed URL", async () => {
    await mod.goto(problemUrl);
    const href = await mod.getByRole("tabpanel", { name: "Overview" }).getByRole("link", { name: "Download" }).getAttribute("href");
    const res = await mod.request.get(href!, { maxRedirects: 0 });
    expect(res.status()).toBe(303);
    const location = res.headers()["location"];
    expect(location).toContain("X-Amz-Signature");
    expect(location).toContain("X-Amz-Expires=300");
    const file = await mod.request.get(location);
    expect(await file.text()).toBe("epoch 300: recall=0.41\n");
    expect(file.headers()["content-disposition"]).toMatch(/^attachment;/);

    const anonRes = await anon.request.get(href!, { maxRedirects: 0 });
    expect(anonRes.status()).toBe(401);
  });

  await test.step("creator edits the live problem → revision 2", async () => {
    await creator.goto(`${problemUrl}/edit`);
    await creator.getByRole("button", { name: "Save changes" }).click();
    await expect(creator.getByText("Nothing changed.")).toBeVisible();

    await creator.locator('input[name="criteria"]').nth(1).fill("Runs at ≥ 20 FPS on Jetson Orin Nano");
    await creator.getByRole("button", { name: "Save changes" }).click();
    await expect(creator.getByText(/Describe what changed/)).toBeVisible();
    await creator.locator("#changeSummary").fill("Raised the FPS target to 20 after the hardware upgrade");
    await creator.getByRole("button", { name: "Save changes" }).click();
    await expect(creator).toHaveURL(/\?updated=2$/);
    await expect(creator.getByText("The requirements were saved as revision 2.")).toBeVisible();
    await expect(creator.getByText("Runs at ≥ 20 FPS on Jetson Orin Nano")).toBeVisible();
  });

  await test.step("a new draft shows the similar published problem", async () => {
    await creator.goto("/problems/new");
    await creator.locator("label").filter({ hasText: "Something is broken" }).click();
    await creator.getByRole("radio", { name: "AI & Machine Learning" }).check({ force: true });
    await creator.getByRole("button", { name: "Continue" }).click();
    await expect(creator).toHaveURL(/edit\?step=2$/);
    await creator.locator("#title").fill("Detection of small solder bridge defects");
    await expect(creator.getByText("Similar problems already on Techsoul")).toBeVisible();
    await expect(creator.getByRole("link", { name: TITLE })).toBeVisible();
  });

  await test.step("after one approved problem, the next publishes directly (no moderation)", async () => {
    // The two submissions above used this user's daily allowance at trust level 1 (E.8).
    await clearRateLimits(`problem-publish:${await userId(creatorUser.email)}`);
    await creator.locator("#summary").fill("Bridges between 0402 pads are not detected at all by the current model.");
    await creator.locator("#description").fill("Same production line as before, different board. ".repeat(4));
    await creator.locator("#currentBehavior").fill("Zero detections on 0402 bridges.");
    await creator.locator("#expectedBehavior").fill("Most 0402 bridges detected.");
    await creator.locator("#attempted").fill("Tiling the image into 640 px crops, which doubled inference time.");
    await creator.locator("#estimatedEffort").selectOption("HALF_DAY");
    await continueTo(creator, 3);
    await creator.locator("#t-model").fill("YOLOv8n");
    await creator.locator("#t-dataset").fill("600 images of 0402 boards");
    await creator.locator("#t-currentMetrics").fill("Recall = 0");
    await creator.locator("#t-targetMetrics").fill("Recall ≥ 0.7");
    await continueTo(creator, 4);
    await creator.locator("#expectedOutcome").fill("A way to detect 0402 bridges without tiling.");
    await creator.locator('input[name="criteria"]').first().fill("Recall ≥ 0.70 on the 0402 validation images");
    await creator.locator("label").filter({ hasText: "Understand the problem" }).click();
    await continueTo(creator, 5);
    await expect(creator.getByText("It goes public immediately.")).toBeVisible();
    await creator.locator('input[name="confirmGuidelines"]').check();
    await creator.getByRole("button", { name: "Publish problem" }).click();
    await expect(creator).toHaveURL(/\?published=1$/);
    await expect(creator.getByText("Your problem is live")).toBeVisible();
  });

  await test.step("My Problems lists both published problems", async () => {
    await creator.goto("/my-problems");
    await expect(creator.getByRole("link", { name: TITLE })).toBeVisible();
    await expect(creator.getByRole("link", { name: "Detection of small solder bridge defects" })).toBeVisible();
  });

  await Promise.all([creatorCtx.close(), modCtx.close(), anonCtx.close()]);
});
