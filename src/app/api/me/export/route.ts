import { getCurrentUser } from "@/modules/auth/dal";
import { exportUserData } from "@/modules/account/service";
import { recordAudit } from "@/modules/audit/service";
import { consumeRateLimit } from "@/modules/rate-limit/service";

/** Download my data (Blueprint C12, DPDP right of access): everything about me, as JSON. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Sign in first.", { status: 401 });
  const limit = await consumeRateLimit(`export:${user.id}`, 5, 24 * 3600);
  if (!limit.ok) return new Response("You can export your data 5 times a day.", { status: 429 });
  const data = await exportUserData(user.id);
  await recordAudit({ actorId: user.id, action: "account.data.export", targetType: "User", targetId: user.id });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="techsoul-data-${user.username}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
