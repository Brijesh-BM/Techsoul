import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { makeUser, signUpVerified } from "./support/helpers";

test.setTimeout(180_000);

test("stage 5: a seeded challenge can be read and its code downloaded", async ({ browser }) => {
  const creator = await (await browser.newContext()).newPage();
  const owner = makeUser("s5owner", "Nisha Owner");
  await signUpVerified(creator, owner);

  const seed = () => execSync(`npm run db:seed:challenges -- --owner ${owner.email}`, { encoding: "utf8" });
  expect(seed()).toMatch(/Challenges: \d+ created/);
  expect(seed()).toContain("0 created, 21 already present");

  const visitor = await (await browser.newContext({ acceptDownloads: true })).newPage();
  await visitor.goto("/problems/challenge-webhook-idempotency");
  await expect(visitor.getByRole("heading", { name: "Webhook retries create duplicate orders" })).toBeVisible();
  await expect(visitor.getByText("webhook-idempotency.zip").first()).toBeVisible();

  // Downloading may require an account, like any attached file.
  const solver = await (await browser.newContext({ acceptDownloads: true })).newPage();
  await signUpVerified(solver, makeUser("s5solver", "Ravi Solver"));
  await solver.goto("/problems/challenge-webhook-idempotency");
  const [download] = await Promise.all([
    solver.waitForEvent("download"),
    solver.getByRole("link", { name: /webhook-idempotency\.zip|Download/ }).first().click(),
  ]);
  expect(download.suggestedFilename()).toBe("webhook-idempotency.zip");
  const bytes = readFileSync(await download.path());
  expect(bytes.subarray(0, 2).toString()).toBe("PK");
  expect(bytes.includes(Buffer.from("webhook-idempotency/webhook.test.mjs"))).toBe(true);
  expect(bytes.includes(Buffer.from(".solutions"))).toBe(false);
});
