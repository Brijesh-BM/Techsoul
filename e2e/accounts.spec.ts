import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { listSubjects, waitForEmailLink } from "./support/mailpit";

// One fresh account per run; the steps share it, so they run in order.
test.describe.configure({ mode: "serial" });

const run = Date.now().toString(36);
const user = {
  displayName: "Asha Tester",
  username: `asha_${run}`,
  email: `asha.${run}@example.test`,
  password: "steady violet compass 42",
  newPassword: "quiet orange harbor 77",
};

async function login(page: Page, password: string, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

test("protected pages send signed-out visitors to log in", async ({ page }) => {
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/login\?next=%2Fsettings$/);
});

test("signup → onboarding → home", async ({ page }) => {
  await page.goto("/signup");
  await page.locator("#displayName").fill(user.displayName);
  await page.locator("#username").fill(user.username);
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill(user.password);
  await page.locator('input[name="ageConfirmed"]').check();
  await page.locator('input[name="termsAccepted"]').check();
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByRole("heading", { name: /Welcome to Techsoul, Asha/ })).toBeVisible();

  const domains = page.getByRole("group", { name: /Technical domains you work in/ });
  await domains.locator("label").filter({ hasText: /Software/ }).first().click();
  await page.getByPlaceholder(/Search technologies/).fill("Python");
  await page.getByRole("button", { name: "Python", exact: true }).click();
  await page.getByLabel("Other skills").fill("API design, debugging");

  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "How Techsoul works" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Finish" }).click();

  await expect(page).toHaveURL(/\/home\?welcome=1$/);
});

test("email verification link works once", async ({ page }) => {
  await login(page, user.password);
  await expect(page).toHaveURL(/\/home$/);

  const link = await waitForEmailLink(user.email, /verify/i, "/verify-email");
  await page.goto(link);
  await page.getByRole("button", { name: "Verify my email" }).click();
  await expect(page.getByText("Your email is verified.")).toBeVisible();

  // Reusing the link is rejected.
  await page.goto(link);
  await page.getByRole("button", { name: "Verify my email" }).click();
  await expect(page.getByText(/invalid or was already used|already verified/)).toBeVisible();
});

test("edit profile, upload a picture, view the public profile", async ({ page }) => {
  await login(page, user.password, "/profile/edit");
  await expect(page).toHaveURL(/\/profile\/edit$/);

  await page.locator("#headline").fill("Embedded engineer working on low-power sensors");
  await page.locator("#location").fill("Bengaluru, India");
  await page.locator("#githubUrl").fill("https://github.com/asha-tester");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();

  // A picture with EXIF metadata; the server must re-encode it and drop the metadata.
  const png = await sharp({ create: { width: 600, height: 400, channels: 3, background: "#527d5b" } })
    .jpeg()
    .withMetadata({ exif: { IFD0: { Artist: "should-be-removed" } } })
    .toBuffer();
  await page.getByLabel("Choose a profile picture").setInputFiles({ name: "me.jpg", mimeType: "image/jpeg", buffer: png });
  await page.getByRole("button", { name: "Upload picture" }).click();
  await expect(page.getByText("Profile picture updated.")).toBeVisible();

  // A non-image renamed to .png is refused.
  await page.getByLabel("Choose a profile picture").setInputFiles({
    name: "evil.png",
    mimeType: "image/png",
    buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"),
  });
  await page.getByRole("button", { name: "Upload picture" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /PNG, JPEG or WebP/i })).toBeVisible();

  await page.goto(`/u/${user.username}`);
  await expect(page.getByRole("heading", { name: user.displayName })).toBeVisible();
  await expect(page.getByText("Embedded engineer working on low-power sensors")).toBeVisible();
  await expect(page.getByText("Python")).toBeVisible();
  await expect(page.getByText("API design")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(user.email);

  const avatar = page.locator('img[src^="/media/avatars/"]').first();
  const src = await avatar.getAttribute("src");
  const res = await page.request.get(src!);
  expect(res.headers()["content-type"]).toBe("image/webp");
  const meta = await sharp(await res.body()).metadata();
  expect([meta.width, meta.height, meta.exif]).toEqual([256, 256, undefined]);
});

test("logout, wrong password, and open-redirect protection", async ({ page }) => {
  await login(page, user.password);
  await expect(page).toHaveURL(/\/home$/);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/localhost:3100\/$/);
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login\?next=%2Fhome$/);

  await login(page, "not my password at all");
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();

  await login(page, user.password, "https://evil.example/steal");
  await expect(page).toHaveURL(/localhost:3100\/home$/);
});

test("forgot password → reset → old password stops working", async ({ page }) => {
  const started = new Date(Date.now() - 1000);
  await page.goto("/forgot-password");
  await page.locator("#email").fill(user.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(/If an account exists/i)).toBeVisible();

  const link = await waitForEmailLink(user.email, /reset/i, "/reset-password", started);
  await page.goto(link);
  await page.locator("#password").fill(user.newPassword);
  await page.locator("#confirmPassword").fill(user.newPassword);
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page).toHaveURL(/\/login\?reset=1$/);

  await login(page, user.password);
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
  await login(page, user.newPassword);
  await expect(page).toHaveURL(/\/home$/);

  expect((await listSubjects(user.email)).some((s) => /password.*changed/i.test(s))).toBe(true);
});

test("change password in settings", async ({ page }) => {
  await login(page, user.newPassword, "/settings");
  await expect(page).toHaveURL(/\/settings$/);
  await page.locator("#currentPassword").fill(user.newPassword);
  await page.locator("#newPassword").fill(user.password);
  await page.locator("#confirmPassword").fill(user.password);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed.")).toBeVisible();
});

test("repeated wrong logins for one email are rate-limited", async ({ page }) => {
  const victim = `nobody.${run}@example.test`;
  await page.goto("/login");
  for (let i = 0; i < 11; i++) {
    await page.locator("#email").fill(victim);
    await page.locator("#password").fill(`wrong password ${i}`);
    // Wait for each attempt to finish (React clears the password field afterwards) before the next.
    await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), page.getByRole("button", { name: "Log in" }).click()]);
    await expect(page.getByText(/Incorrect email or password\.|Too many attempts/)).toBeVisible();
    await expect(page.locator("#password")).toHaveValue("");
  }
  await expect(page.getByText(/Too many attempts/)).toBeVisible();
});
