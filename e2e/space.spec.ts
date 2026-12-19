import { expect, test } from "@playwright/test";
import { codename } from "../src/lib/codename";
import { insertProblem, makeUser, signUpVerified } from "./support/helpers";

test.setTimeout(120_000);

const run = `sp${Date.now().toString(36)}`;
const title = `Kafka consumer lag spikes nightly ${run}`;

test("space: launcher, star map, search, list view and the flight to a problem", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const creator = makeUser("astro", "Asha Astro");
  let id = "";

  await test.step("fixture", async () => {
    await signUpVerified(page, creator);
    id = await insertProblem({
      creatorEmail: creator.email, title, domain: "software-engineering", type: "bug-error", tech: ["docker"],
      difficulty: "INTERMEDIATE", effort: "HALF_DAY", help: "TECHNICAL_SOLUTION", solutions: 0, publishedDaysAgo: 1,
    });
  });

  const code = codename(id);

  await test.step("the Space link opens Space", async () => {
    await page.goto("/explore");
    await page.getByRole("link", { name: "Open Space map" }).click();
    await expect(page).toHaveURL(/\/space$/);
    await expect(page.getByRole("heading", { name: "Space" })).toBeVisible();
    await expect(page.locator("canvas").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Open Space map" })).toHaveCount(0);
  });

  await test.step("search by codename narrows the list view", async () => {
    await page.getByRole("searchbox", { name: "Search problems in Space" }).fill(code);
    await page.getByRole("button", { name: "List view" }).click();
    const list = page.getByRole("dialog", { name: "Problems in Space" });
    await expect(list.getByRole("button", { name: new RegExp(code) })).toHaveCount(1);
    await expect(list.getByText(title)).toBeVisible();
  });

  await test.step("choosing a star flies to the problem", async () => {
    await page.getByRole("dialog", { name: "Problems in Space" }).getByRole("button", { name: new RegExp(code) }).click();
    await expect(page.getByRole("status").getByText(code)).toBeVisible();
    await page.waitForURL(new RegExp(`/problems/${id}$`), { timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    // Only the visible one: a previously visited page (Explore) stays mounted but hidden and also shows this codename.
    await expect(page.getByTitle("Problem codename").filter({ visible: true })).toHaveText(code);
  });

  await test.step("Escape leaves Space", async () => {
    await page.goto("/space");
    await expect(page.getByRole("heading", { name: "Space" })).toBeVisible();
    await expect(page.locator("[data-space-ready='true']")).toBeAttached();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/explore/);
  });

  await ctx.close();
});
