import { getHealthReport } from "@/modules/system/health";

/** GET /api/health — liveness and database connectivity, for local checks and uptime monitors. */
export async function GET() {
  const report = await getHealthReport();
  return Response.json(report, {
    status: report.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
