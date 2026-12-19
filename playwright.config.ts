import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against a production build on port 3100, using the
 * Microsoft Edge already installed on the machine (no browser download).
 * Requires `npm run services:up` (Postgres, storage, Mailpit) and `npm run build`.
 */
const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1, // parallel files overload a laptop and end up slower
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["list"], ["github"]] : [["list"]],
  globalSetup: "./e2e/support/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Recording slows every test. To inspect a failure locally, rerun that file with --trace on.
    trace: process.env.CI ? "retain-on-failure" : "off",
  },
  projects: [{ name: "edge", use: { ...devices["Desktop Edge"], channel: "msedge" } }],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    // Local test server only: there is no ClamAV daemon here.
    env: { ALLOW_UNSCANNED_UPLOADS: "true", FIRST_POST_MODERATION: "true" },
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
