import type { NextRequest } from "next/server";
import { getClientIp } from "@/lib/request";
import { findSimilarProblems } from "@/modules/problems/queries";
import { consumeRateLimit } from "@/modules/rate-limit/service";

/** Similar public problems for a title being typed (Blueprint C10). Public data only. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.slice(0, 200) ?? "";
  const exclude = request.nextUrl.searchParams.get("exclude")?.slice(0, 40) ?? undefined;

  const limit = await consumeRateLimit(`similar:${await getClientIp()}`, 120, 60);
  if (!limit.ok) return Response.json({ results: [] }, { status: 429 });

  const results = await findSimilarProblems(q, exclude);
  return Response.json({ results }, { headers: { "Cache-Control": "no-store" } });
}
