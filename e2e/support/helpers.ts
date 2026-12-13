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
  // All test accounts come from one local IP; the 5-per-hour sign-up limit is per IP.
  await clearRateLimits("signup:ip:");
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
  // Same reason: the 20-per-15-minutes verification limit is per IP, and every test account shares one.
  await clearRateLimits("verify:ip:");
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

type ProblemFixture = {
  creatorEmail: string;
  title: string;
  domain: string;
  type: string;
  tech?: string[];
  status?: string;
  difficulty?: string | null;
  effort?: string;
  help?: string;
  solutions?: number;
  comments?: number;
  participants?: number;
  publishedDaysAgo?: number;
  criteria?: string[];
};

/** Insert a problem directly (local database only), for discovery tests that need many problems. */
export async function insertProblem(f: ProblemFixture): Promise<string> {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const id = `e2e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const status = f.status ?? "OPEN";
    const published = status === "DRAFT" || status === "PENDING_REVIEW" ? null : new Date(Date.now() - (f.publishedDaysAgo ?? 0) * 86_400_000);
    await client.query(
      `INSERT INTO problems (id, "creatorId", "categoryId", "domainId", status, title, summary, description,
         "currentBehavior", "expectedBehavior", attempted, difficulty, "estimatedEffort", "expectedOutcome", "helpLevel",
         "publishedAt", "revisedAt", "lastActivityAt", "currentRevision", "solutionCount", "commentCount", "participantCount", "updatedAt")
       VALUES ($1, (SELECT id FROM users WHERE email = $2), (SELECT id FROM categories WHERE slug = $3), (SELECT id FROM domains WHERE slug = $4),
         $5::"ProblemStatus", $6, $7, $8, 'Current behavior text.', 'Expected behavior text.', 'Tried several things already.',
         $9::"Difficulty", $10::"EstimatedEffort", 'A clear expected outcome.', $11::"HelpLevel",
         $12::timestamp, $12::timestamp, COALESCE($12::timestamp, now()), $13, $14, $15, $16, now())`,
      [
        id, f.creatorEmail, f.type, f.domain, status, f.title,
        `Summary for ${f.title} with enough characters.`, `Detailed description of ${f.title}. `.repeat(4),
        f.difficulty === undefined ? "INTERMEDIATE" : f.difficulty, f.effort ?? "HALF_DAY", f.help ?? "TECHNICAL_SOLUTION",
        published, published ? 1 : 0, f.solutions ?? 0, f.comments ?? 0, f.participants ?? 0,
      ],
    );
    for (const [order, text] of (f.criteria ?? ["Works as described in the expected outcome"]).entries()) {
      await client.query(`INSERT INTO acceptance_criteria (id, "problemId", "order", text) VALUES ($1, $2, $3, $4)`, [`${id}c${order}`, id, order, text]);
    }
    for (const slug of f.tech ?? []) {
      await client.query(
        `INSERT INTO problem_technologies ("problemId", "technologyId") VALUES ($1, (SELECT id FROM technologies WHERE slug = $2))`,
        [id, slug],
      );
    }
    return id;
  } finally {
    await client.end();
  }
}

/** Run a statement against the local test database (e.g. to backdate timestamps for job tests). */
export async function runSql(statement: string, params: unknown[] = []) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return (await client.query(statement, params)).rows;
  } finally {
    await client.end();
  }
}
