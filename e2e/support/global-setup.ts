import "dotenv/config";
import { Client } from "pg";

/**
 * All E2E requests come from the same local address, so clear the rate-limit
 * counters first (development database only) to keep runs repeatable.
 */
export default async function globalSetup() {
  const url = process.env.DATABASE_URL;
  if (!url || !/localhost|127\.0\.0\.1/.test(url)) {
    throw new Error("E2E tests only run against a local DATABASE_URL.");
  }
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('DELETE FROM rate_limit_buckets');
  } finally {
    await client.end();
  }
}
