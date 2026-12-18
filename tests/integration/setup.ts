import { execSync } from "node:child_process";

/** Creates the test database if needed, applies migrations and seeds the taxonomy. */
export default function setup() {
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
  execSync("npm run db:seed", { stdio: "inherit" });
}
