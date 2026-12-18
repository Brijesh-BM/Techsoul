import { expect, test } from "@playwright/test";
import { clearRateLimits } from "./support/helpers";

/** The pages that answer an audience's first questions: FAQ, For teams, Contact, and the landing comparison. */
test("public pages: FAQ, for teams, contact form and the landing comparison", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("table", { name: /How Techsoul compares/ })).toBeVisible();
  await expect(page.getByText("The questions everyone asks")).toBeVisible();

  await page.goto("/faq");
  await expect(page.getByRole("heading", { level: 1, name: /Straight answers/ })).toBeVisible();
  await page.getByText("Who owns the solution?").click();
  await expect(page.getByText(/The solver, until their solution is accepted/)).toBeVisible();

  await page.goto("/for-teams");
  await expect(page.getByRole("heading", { level: 1, name: /Bring the problems/ })).toBeVisible();
  await page.getByRole("link", { name: /Talk to us/ }).click();
  await expect(page).toHaveURL(/\/contact\?topic=teams/);
  await expect(page.getByLabel("Topic")).toHaveValue("teams");

  await clearRateLimits("contact:ip:");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Tell us your name.")).toBeVisible();
  await page.locator("#name").fill("Asha Rao");
  await page.locator("#email").fill("asha@example.com");
  await page.locator("#message").fill("We have a hard data pipeline problem we would like to post.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText(/your message is with the team/)).toBeVisible();

  const og = await page.request.get("/opengraph-image");
  expect(og.status()).toBe(200);
  expect(og.headers()["content-type"]).toContain("image/png");
});
