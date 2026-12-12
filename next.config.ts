import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";
/** HTTPS-only headers apply when the app is served over HTTPS (not for a local production build). */
const isHttps = (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://");

/**
 * Content-Security-Policy (v1 §18, Blueprint Phase 8). Everything is served from our own origin:
 * uploaded files are never rendered by the app (downloads are attachments on the storage domain),
 * and avatars are re-encoded images under /media. 'unsafe-inline' scripts are required by the
 * statically prerendered shell (Cache Components), which cannot carry a per-request nonce;
 * user content is never rendered as HTML, so the remaining risk is limited.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

/** Security headers for every response. */
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  ...(isHttps ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Avatars are limited to 2 MB (Blueprint E.9) + multipart overhead. Larger uploads
      // (problem resources, solution artifacts) go through route handlers, not Server Actions.
      bodySizeLimit: "2200kb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
