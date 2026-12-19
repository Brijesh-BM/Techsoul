import { expect, test, type Page } from "@playwright/test";
import { insertProblem, makeUser, signUpVerified } from "./support/helpers";

test.setTimeout(120_000);

// A token that only this run's problems contain, so searches are isolated from other data.
const run = `zq${Date.now().toString(36)}`;
const T = {
  quant: `Quantization drops accuracy ${run}`,
  container: `Container exits with code 137 ${run}`,
  resolved: `Resolved tokenizer issue ${run}`,
  draft: `Secret draft ${run}`,
};

const cardTitles = (page: Page) => page.locator("article h3").allInnerTexts();

test("explore: search, filters, sorting, bookmarks, track record and SEO", async ({ browser }) => {
  const userCtx = await browser.newContext();
  const anonCtx = await browser.newContext();
  const user = await userCtx.newPage();
  const anon = await anonCtx.newPage();
  const creator = makeUser("finder", "Farah Finder");
  const ids: Record<keyof typeof T, string> = { quant: "", container: "", resolved: "", draft: "" };

  await test.step("fixtures", async () => {
    await signUpVerified(user, creator);
    ids.quant = await insertProblem({
      creatorEmail: creator.email, title: T.quant, domain: "ai-ml", type: "ai-ml", tech: ["python", "pytorch"],
      difficulty: "ADVANCED", effort: "ONE_TO_THREE_DAYS", help: "TECHNICAL_SOLUTION", solutions: 0, publishedDaysAgo: 3,
    });
    ids.container = await insertProblem({
      creatorEmail: creator.email, title: T.container, domain: "software-engineering", type: "bug-error", tech: ["docker"],
      difficulty: "BEGINNER", effort: "UNDER_2_HOURS", help: "EXPLANATION", solutions: 3, comments: 9, participants: 4, publishedDaysAgo: 1,
    });
    ids.resolved = await insertProblem({ creatorEmail: creator.email, title: T.resolved, domain: "ai-ml", type: "ai-ml", status: "RESOLVED", publishedDaysAgo: 40 });
    ids.draft = await insertProblem({ creatorEmail: creator.email, title: T.draft, domain: "ai-ml", type: "ai-ml", status: "DRAFT" });
  });

  await test.step("search finds open problems only by default; drafts never", async () => {
    await anon.goto(`/explore?q=${run}`);
    expect((await cardTitles(anon)).sort()).toEqual([T.container, T.quant].sort());
    await expect(anon.getByText(/2\s+problems\s+for/)).toBeVisible();

    await anon.goto(`/explore?q=${run}&status=all`);
    expect((await cardTitles(anon)).sort()).toEqual([T.container, T.quant, T.resolved].sort());
    await expect(anon.locator("body")).not.toContainText(T.draft);
  });

  await test.step("typing a search and choosing filters updates the URL", async () => {
    await anon.goto("/explore");
    await anon.getByRole("searchbox", { name: "Search problems" }).fill(run);
    await anon.getByRole("button", { name: "Search" }).click();
    await expect(anon).toHaveURL(new RegExp(`/explore\\?q=${run}$`));
    await anon.getByLabel("Technology").selectOption("python");
    await expect(anon).toHaveURL(/tech=python/);
    await expect.poll(() => cardTitles(anon)).toEqual([T.quant]);
    await anon.getByLabel("Technology").selectOption("");
    await anon.getByLabel("Effort").selectOption("UNDER_2_HOURS");
    await expect.poll(() => cardTitles(anon)).toEqual([T.container]);
    await anon.getByRole("link", { name: "Clear search and filters" }).click();
    await expect(anon).toHaveURL(/\/explore$/);
  });

  await test.step("other filters", async () => {
    const only = async (qs: string, expected: string[]) => {
      await anon.goto(`/explore?q=${run}&${qs}`);
      expect((await cardTitles(anon)).sort()).toEqual(expected.sort());
    };
    await only("domain=software-engineering", [T.container]);
    await only("type=ai-ml", [T.quant]);
    await only("difficulty=ADVANCED", [T.quant]);
    await only("help=EXPLANATION", [T.container]);
    await only("posted=7d&status=all", [T.container, T.quant]);
    await only("status=resolved", [T.resolved]);
  });

  await test.step("a technology name alone finds problems tagged with it", async () => {
    await anon.goto("/explore?q=pytorch&status=all&sort=newest");
    await expect(anon.getByRole("link", { name: T.quant })).toBeVisible();
  });

  await test.step("one-click filters", async () => {
    await anon.goto(`/explore?q=${run}`);
    const quick = anon.getByRole("navigation", { name: "Quick filters" });
    await expect(quick.getByRole("link", { name: "Matches my skills" })).toHaveCount(0);
    await quick.getByRole("link", { name: "Review time promised" }).click();
    await expect(anon).toHaveURL(/promise=1/);
    await expect.poll(() => cardTitles(anon)).toEqual([]);
    await quick.getByRole("link", { name: "Review time promised" }).click();
    await expect.poll(() => cardTitles(anon).then((t) => t.length)).toBe(2);
  });

  await test.step("sorting", async () => {
    await anon.goto(`/explore?q=${run}&sort=discussed`);
    expect((await cardTitles(anon))[0]).toBe(T.container);
    await anon.goto(`/explore?q=${run}&sort=needs`);
    expect((await cardTitles(anon))[0]).toBe(T.quant);
    await anon.goto(`/explore?q=${run}&sort=newest`);
    expect((await cardTitles(anon))[0]).toBe(T.container);
    await expect(anon.locator("article", { hasText: T.quant }).getByText("Needs a first solution")).toBeVisible();
  });

  await test.step("creator track record chip", async () => {
    // 3 published problems, 1 finished (resolved) → 100% acceptance.
    await anon.goto(`/explore?q=${run}`);
    await expect(anon.locator("article", { hasText: T.quant }).getByText("Accepts 100%")).toBeVisible();
    await anon.goto(`/u/${creator.username}`);
    await expect(anon.getByText("Accepts 100%")).toBeVisible();
    await expect(anon.getByText("Problems created").locator("..")).toContainText("3");
  });

  await test.step("bookmarks", async () => {
    // Signed-out visitors are sent to log in.
    await anon.goto(`/explore?q=${run}`);
    await anon.locator("article", { hasText: T.quant }).getByRole("link", { name: "Sign in to save this problem" }).click();
    await expect(anon).toHaveURL(/\/login\?next=/);

    await user.goto(`/explore?q=${run}`);
    const save = user.locator("article", { hasText: T.quant }).getByRole("button", { name: "Save to bookmarks" });
    await Promise.all([user.waitForResponse((r) => r.request().method() === "POST" && r.ok()), save.click()]);
    await expect(user.locator("article", { hasText: T.quant }).getByRole("button", { name: "Remove from bookmarks" })).toBeVisible();

    await user.goto("/bookmarks");
    await expect(user.getByRole("link", { name: T.quant })).toBeVisible();
    // The state persists and the problem page shows it too.
    await user.goto(`/problems/${ids.quant}`);
    await expect(user.getByRole("button", { name: "Remove from bookmarks" })).toBeVisible();
    await Promise.all([
      user.waitForResponse((r) => r.request().method() === "POST" && r.ok()),
      user.getByRole("button", { name: "Remove from bookmarks" }).click(),
    ]);
    await expect(user.getByRole("button", { name: "Save to bookmarks" })).toBeVisible();
    await user.goto("/bookmarks");
    await expect(user.getByText("No saved problems yet")).toBeVisible();
  });

  await test.step("search engines see public problems only (C16)", async () => {
    await anon.goto(`/problems/${ids.quant}`);
    await expect(anon).toHaveTitle(new RegExp(T.quant));
    // Browsers and JavaScript-running crawlers (Googlebot) get metadata streamed into the page;
    // HTML-only bots (link previews) get it in <head> before the body (Next.js streaming metadata).
    await expect(anon.locator('meta[name="description"]').first()).toHaveAttribute("content", new RegExp(`Summary for ${T.quant}`));
    const html = await (
      await anon.request.get(`/problems/${ids.quant}`, { headers: { "User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)" } })
    ).text();
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head).toContain(`<title>${T.quant}`);
    expect(head).toMatch(new RegExp(`<meta name="description" content="Summary for ${T.quant}`));
    expect(head).toContain(`rel="canonical"`);

    const sitemap = await (await anon.request.get("/sitemap.xml")).text();
    expect(sitemap).toContain(`/problems/${ids.quant}`);
    expect(sitemap).not.toContain(ids.draft);
    const robots = await (await anon.request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /api/");
    expect(robots).toContain("Sitemap:");

    // A draft's page reveals nothing in its metadata either.
    await anon.goto(`/problems/${ids.draft}`);
    await expect(anon).not.toHaveTitle(new RegExp(run));
    await expect(anon.locator('head meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  });

  await Promise.all([userCtx.close(), anonCtx.close()]);
});
