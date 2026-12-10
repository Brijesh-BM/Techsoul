import "server-only";
import { db } from "@/lib/db";

export type HealthReport = {
  status: "ok" | "degraded";
  checks: { database: "ok" | "unreachable" };
  timestamp: string;
};

/** Checks the services the app cannot work without. Never leaks error details to callers. */
export async function getHealthReport(): Promise<HealthReport> {
  let database: HealthReport["checks"]["database"] = "ok";
  try {
    await db.$queryRaw`SELECT 1`;
  } catch (error) {
    console.error("[health] database check failed", error);
    database = "unreachable";
  }
  return {
    status: database === "ok" ? "ok" : "degraded",
    checks: { database },
    timestamp: new Date().toISOString(),
  };
}
