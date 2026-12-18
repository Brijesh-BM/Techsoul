import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Tests that run the real server actions against a real PostgreSQL database.
 * They use their own database (created and migrated automatically), never the development one.
 */
const url = process.env.TEST_DATABASE_URL ?? "postgresql://techsoul:techsoul_dev_password@localhost:5433/techsoul_test?schema=public";
if (!/@(localhost|127\.0\.0\.1)[:/].*_test\b/.test(url)) throw new Error("Integration tests only run against a local database whose name ends in _test.");
process.env.DATABASE_URL = url;

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.int.ts"],
    env: { DATABASE_URL: url },
    globalSetup: ["./tests/integration/setup.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
