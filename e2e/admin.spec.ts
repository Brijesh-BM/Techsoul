import { expect, test, type Page } from "@playwright/test";
import { insertProblem, makeUser, runSql, setRole, signUpVerified } from "./support/helpers";

test.setTimeout(300_000);

const run = `ad${Date.now().toString(36)}`;

async function reputationOf(email: string) {
  const rows = await runSql(`SELECT COALESCE(SUM(r.amount), 0)::int AS n FROM reputation_events r JOIN users u ON u.id = r."userId" WHERE u.email = $1`, [email]);
  return rows[0].n as number;
}

async function report(page: Page, reason: string, details: string, scope = page.locator("body")) {
  await scope.getByRole("button", { name: /^Report/ }).first().click();
  await page.getByRole("combobox", { name: "Reason" }).selectOption({ label: reason });
  await page.getByRole("textbox", { name: "Details" }).fill(details);
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByText(/a moderator will review this/)).toBeVisible();
}

test("admin & security: reports, removal, restore, suspension, audit, taxonomy, data rights, CSP", async ({ browser }) => {
  const ctx = async () => (await browser.newContext()).newPage();
  const [admin, author, reporter, anon] = await Promise.all([ctx(), ctx(), ctx(), ctx()]);
  const A = makeUser("admin", "Ada Admin");
  const W = makeUser("author", "Wes Writer");
  const R = makeUser("reporter", "Rita Reporter");
  let problemUrl = "";

  await test.step("fixtures; non-staff get a 404 on /admin", async () => {
    await signUpVerified(admin, A);
    await signUpVerified(author, W);
    await signUpVerified(reporter, R);
    await setRole(A.email, "ADMIN");
    const id = await insertProblem({ creatorEmail: W.email, title: `Totally legit problem ${run}`, domain: "software-engineering", type: "bug-error" });
    problemUrl = `/problems/${id}`;
    await author.goto(`${problemUrl}?tab=discussion`);
    await author.getByRole("textbox", { name: "Your comment" }).fill(`Buy cheap followers at spam.example ${run}`);
    await author.getByRole("button", { name: "Post" }).click();
    await expect(author.getByRole("list", { name: "Discussion" }).getByText(/Buy cheap followers/)).toBeVisible();

    await reporter.goto("/admin");
    await expect(reporter.getByText("Page not found")).toBeVisible();
  });

  await test.step("users report a comment and a problem", async () => {
    await reporter.goto(`${problemUrl}?tab=discussion`);
    const comment = reporter.getByRole("list", { name: "Discussion" }).locator("article", { hasText: "Buy cheap followers" });
    await report(reporter, "Spam", "Advertising, not a technical comment.", comment);
    await reporter.goto(problemUrl);
    await report(reporter, "Fake problem", "Looks like a test post.");
  });

  await test.step("admin removes the comment: hidden, kept, author penalised and told", async () => {
    await admin.goto("/admin");
    await expect(admin.getByRole("link", { name: /Open reports/ })).toBeVisible();
    await admin.goto("/admin/reports");
    const item = admin.getByRole("list", { name: "Reports" }).getByRole("listitem").filter({ hasText: `spam.example ${run}` });
    await item.getByRole("combobox", { name: "Action" }).selectOption("remove");
    await item.getByRole("textbox", { name: "Note" }).fill("Spam links are not allowed.");
    await item.getByRole("button", { name: "Apply" }).click();
    await expect(item).toHaveCount(0); // resolved reports leave the open queue

    await anon.goto(`${problemUrl}?tab=discussion`);
    // Hidden from users (a removed comment without replies disappears), but kept for the record.
    await expect(anon.getByText(/Buy cheap followers/)).toHaveCount(0);
    const kept = await runSql(`SELECT body, "removedAt" FROM comments WHERE body LIKE $1`, [`%${run}%`]);
    expect(kept[0].body).toContain("Buy cheap followers");
    expect(kept[0].removedAt).not.toBeNull();
    expect(await reputationOf(W.email)).toBe(-50);
    const told = await runSql(`SELECT n.type FROM notifications n JOIN users u ON u.id = n."userId" WHERE u.email = $1`, [W.email]);
    expect(told.map((t) => t.type)).toContain("moderation.removed");
    const thanked = await runSql(`SELECT n.type FROM notifications n JOIN users u ON u.id = n."userId" WHERE u.email = $1`, [R.email]);
    expect(thanked.map((t) => t.type)).toContain("moderation.report_resolved");
  });

  await test.step("dismiss the other report; restore the comment (penalty reversed)", async () => {
    await admin.goto("/admin/reports");
    const item = admin.getByRole("list", { name: "Reports" }).getByRole("listitem").filter({ hasText: `Totally legit problem ${run}` });
    await item.getByRole("button", { name: "Apply" }).click(); // default: dismiss
    await expect(item).toHaveCount(0);

    await admin.goto("/admin/reports?status=resolved");
    const actioned = admin.getByRole("list", { name: "Reports" }).getByRole("listitem").filter({ hasText: `spam.example ${run}` });
    await actioned.getByRole("button", { name: "Restore content" }).click();
    await expect(actioned.getByRole("button", { name: "Restore content" })).toHaveCount(0);
    await anon.goto(`${problemUrl}?tab=discussion`);
    await expect(anon.getByText(/Buy cheap followers/)).toBeVisible();
    expect(await reputationOf(W.email)).toBe(0);
  });

  await test.step("suspension ends sessions immediately; reactivate; all of it is in the audit log", async () => {
    await admin.goto(`/admin/users?q=${W.username}`);
    const row = admin.getByRole("list", { name: "Users" }).getByRole("listitem").filter({ hasText: `@${W.username}` });
    admin.once("dialog", (d) => d.accept());
    await row.getByRole("textbox", { name: "Reason" }).fill("Repeated spam");
    await row.getByRole("button", { name: "Suspend" }).click();
    await expect(row.getByText(/Account suspended/)).toBeVisible();

    await author.goto("/home");
    await expect(author).toHaveURL(/\/login/);

    await admin.reload();
    await admin.getByRole("list", { name: "Users" }).getByRole("listitem").filter({ hasText: `@${W.username}` }).getByRole("button", { name: "Reactivate" }).click();
    await admin.goto("/admin/audit?action=moderation.");
    await expect(admin.getByText("moderation.content.remove").first()).toBeVisible();
    await expect(admin.getByText("moderation.content.restore").first()).toBeVisible();
    await expect(admin.getByText("moderation.report.dismiss").first()).toBeVisible();
    await admin.goto("/admin/audit?action=admin.user");
    await expect(admin.getByText("admin.user.suspend").first()).toBeVisible();
    await expect(admin.getByText("admin.user.unsuspend").first()).toBeVisible();
  });

  await test.step("technology suggestion → approval → usable", async () => {
    const name = `Zigtool${run}`;
    await reporter.goto("/problems/new");
    await reporter.getByText("Can’t find a technology? Suggest it").click();
    await reporter.getByRole("textbox", { name: "Technology name" }).fill(name);
    await reporter.getByRole("button", { name: "Suggest" }).click();
    await expect(reporter.getByText(/will be available once a moderator approves it/)).toBeVisible();

    await admin.goto("/admin/taxonomy");
    const row = admin.getByRole("list", { name: "Technology suggestions" }).getByRole("listitem").filter({ hasText: name });
    await row.getByRole("button", { name: "Approve" }).click();
    await expect(row).toHaveCount(0); // approved suggestions leave the queue

    await reporter.goto("/problems/new");
    await reporter.getByPlaceholder(/Search technologies/).fill(name);
    await expect(reporter.getByRole("button", { name, exact: true })).toBeVisible();
  });

  await test.step("data export contains my data", async () => {
    await author.goto("/login");
    await author.locator("#email").fill(W.email);
    await author.locator("#password").fill(W.password);
    await author.getByRole("button", { name: "Log in" }).click();
    await expect(author).toHaveURL(/\/home/);
    const res = await author.request.get("/api/me/export");
    expect(res.headers()["content-disposition"]).toMatch(/^attachment;/);
    const data = await res.json();
    expect(data.user.username).toBe(W.username);
    expect(data.problems.map((p: { title: string }) => p.title)).toContain(`Totally legit problem ${run}`);
    expect(data.comments.length).toBeGreaterThan(0);
    expect((await anon.request.get("/api/me/export")).status()).toBe(401);
  });

  await test.step("account deletion erases personal data and closes open work", async () => {
    await author.goto("/settings");
    await author.getByText("Delete my account").first().click();
    await author.locator("#delete-password").fill(W.password);
    await author.locator("#delete-confirm").fill("DELETE");
    await author.getByRole("button", { name: "Delete my account permanently" }).click();
    await expect(author).toHaveURL(/\/\?deleted=1$/);

    await anon.goto(`/u/${W.username}`);
    await expect(anon.getByText("Page not found")).toBeVisible();
    await anon.goto(problemUrl);
    await expect(anon.getByText("Closed", { exact: true }).first()).toBeVisible();
    await expect(anon.getByText("Posted by").locator("..")).toContainText("Deleted user");

    await anon.goto("/login");
    await anon.locator("#email").fill(W.email);
    await anon.locator("#password").fill(W.password);
    await anon.getByRole("button", { name: "Log in" }).click();
    await expect(anon.getByText("Incorrect email or password.")).toBeVisible();
  });

  await test.step("security headers", async () => {
    const res = await anon.request.get("/explore");
    const csp = res.headers()["content-security-policy"];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  });
});
