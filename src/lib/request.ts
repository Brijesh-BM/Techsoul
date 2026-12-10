import "server-only";
import { headers } from "next/headers";

/**
 * Best-effort client IP for rate limiting. Behind a proxy/CDN the first X-Forwarded-For entry
 * is the client; configure the hosting platform to overwrite (not append to) this header.
 */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

export async function getUserAgent(): Promise<string | null> {
  const ua = (await headers()).get("user-agent");
  return ua ? ua.slice(0, 300) : null;
}

/**
 * Only allow same-site relative redirect targets (prevents open redirects via ?next=).
 * Returns `fallback` for anything that isn't a plain absolute path on this site.
 */
export function safeRedirectPath(value: unknown, fallback = "/home"): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\r\n]/.test(value)) return fallback;
  return value;
}
