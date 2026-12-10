import "dotenv/config";
import { expect, type Page } from "@playwright/test";
import { Client } from "pg";
import { waitForEmailLink } from "./mailpit";

export type TestUser = { displayName: string; username: string; email: string; password: string };

export function makeUser(prefix: string, displayName: string): TestUser {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  return { displayName, username: `${prefix}_${id}`, email: `${prefix}.${id}@example.test`, password: "steady violet compass 42" };
}

/** Sign up (which signs in), verify the email through Mailpit, and skip onboarding. */
export async function signUpVerified(page: Page, user: TestUser) {
  await page.goto("/signup");
  await page.locator("#displayName").fill(user.displayName);
  await page.locator("#username").fill(user.username);
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill(user.password);
  await page.locator('input[name="ageConfirmed"]').check();
  await page.locator('input[name="termsAccepted"]').check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page).toHaveURL(/\/home/);

  await page.goto(await waitForEmailLink(user.email, /verify/i, "/verify-email"));
  await page.getByRole("button", { name: "Verify my email" }).click();
  await expect(page.getByText("Your email is verified.")).toBeVisible();
}

/** Grant a staff role directly in the local database (same as `npm run user:role`). */
export async function setRole(email: string, role: "USER" | "MODERATOR" | "ADMIN") {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query("UPDATE users SET role = $1 WHERE email = $2", [role, email]);
  } finally {
    await client.end();
  }
}

/** Clear rate-limit counters whose key contains `fragment` (local database only). */
export async function clearRateLimits(fragment: string) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query("DELETE FROM rate_limit_buckets WHERE key LIKE $1", [`%${fragment}%`]);
  } finally {
    await client.end();
  }
}

export async function userId(email: string): Promise<string> {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ id: string }>("SELECT id FROM users WHERE email = $1", [email]);
    return rows[0].id;
  } finally {
    await client.end();
  }
}
