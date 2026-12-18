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
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [["list"]],
  globalSetup: "./e2e/support/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "edge", use: { ...devices["Desktop Edge"], channel: "msedge" } }],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    // Local test server only: there is no ClamAV daemon here.
    env: { ALLOW_UNSCANNED_UPLOADS: "true" },
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
