import type { NextRequest } from "next/server";
import { getBadgeSummary } from "@/modules/skills/queries";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function estimateWidth(text: string): number {
  return Math.max(40, Math.round(text.length * 6.9) + 18);
}

/**
 * Embeddable Proof-of-Skill SVG badge for GitHub READMEs and portfolios:
 *   ![Techsoul Verified](https://your-domain/api/badges/<username>)
 */
export async function GET(_request: NextRequest, context: RouteContext<"/api/badges/[username]">) {
  const { username } = await context.params;
  const summary = await getBadgeSummary(username);
  if (!summary) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const label = "techsoul";
  const value =
    summary.verifiedRuns > 0
      ? `${summary.verifiedRuns} verified · ${summary.accepted} accepted`
      : summary.accepted > 0
        ? `${summary.accepted} accepted`
        : "active solver";

  const labelWidth = estimateWidth(label);
  const valueWidth = estimateWidth(value);
  const totalWidth = labelWidth + valueWidth;
  const valueColor = summary.verifiedRuns > 0 ? "#527d5b" : summary.accepted > 0 ? "#171717" : "#5f5f5f";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="22" role="img" aria-label="${escapeXml(`${label}: ${value}`)}">
  <title>${escapeXml(`${summary.username} on Techsoul: ${value}`)}</title>
  <rect width="${labelWidth}" height="22" fill="#171717"/>
  <rect x="${labelWidth}" width="${valueWidth}" height="22" fill="${valueColor}"/>
  <g fill="#ffffff" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="11">
    <text x="${Math.round(labelWidth / 2)}" y="15">${escapeXml(label)}</text>
    <text x="${labelWidth + Math.round(valueWidth / 2)}" y="15">${escapeXml(value)}</text>
  </g>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
