import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { runAllJobs } from "@/modules/jobs/sweeps";

/**
 * Scheduled jobs for a hosted cron (e.g. every 15 minutes): reminders, stale problems,
 * inactivity and unanswered appeals (Blueprint D.4, D.9, D.10). Requires
 * `Authorization: Bearer <CRON_SECRET>`; disabled when CRON_SECRET is not set.
 */
export async function POST(request: NextRequest) {
  const secret = env.CRON_SECRET;
  if (!secret) return new Response("Not found", { status: 404 });
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return new Response("Unauthorized", { status: 401 });
  const result = await runAllJobs();
  return Response.json(result, { status: result.ok ? 200 : 500, headers: { "Cache-Control": "no-store" } });
}
