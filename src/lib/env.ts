import "server-only";
import { z } from "zod";

/**
 * Server-side environment, validated once at startup.
 * Add every new variable here (and to .env.example) so misconfiguration fails fast and clearly.
 */
const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required")
    .refine((v) => v.startsWith("postgres://") || v.startsWith("postgresql://"), {
      message: "DATABASE_URL must be a PostgreSQL connection string",
    }),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  S3_ENDPOINT: z.url().optional(),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  /** Bearer secret for POST /api/internal/jobs (hosted cron). Unset = endpoint disabled. */
  CRON_SECRET: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(24, "CRON_SECRET must be at least 24 characters").optional()),
  /** Optional ClamAV daemon for malware scanning (Blueprint E.9), e.g. "localhost:3310". */
  /** Optional GitHub OAuth app for "Continue with GitHub". Both unset = the button is hidden. */
  GITHUB_CLIENT_ID: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
  GITHUB_CLIENT_SECRET: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
  /** Optional GitHub token for public API reads (raises limit from 60 to 5,000 req/hr). */
  GITHUB_TOKEN: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
  /** Automated challenge verification runner: "off" (default), "docker" (local/VPS), or "remote". */
  RUNNER_MODE: z.preprocess(
    (v) => (v === "" || v === undefined ? "off" : v),
    z.enum(["off", "docker", "remote"]),
  ),
  /** Remote runner HTTP endpoint (required when RUNNER_MODE="remote"). */
  RUNNER_URL: z.preprocess((v) => (v === "" ? undefined : v), z.url().optional()),
  /** Shared bearer secret for authenticating with RUNNER_URL. */
  RUNNER_SECRET: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(16).optional()),
  CLAMAV_HOST: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
  /** Production only: accept uploads without a malware scanner. Never set this on a public server. */
  ALLOW_UNSCANNED_UPLOADS: z.string().optional().transform((v) => v === "true"),
  /**
   * Optional manual moderation queue for a user's very first problem.
   * Defaults to false so verified creators passing the quality checklist publish immediately.
   */
  FIRST_POST_MODERATION: z.preprocess(
    (v) => v === "true" || v === "1",
    z.boolean().default(false),
  ),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

function loadEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}\nSee .env.example.`);
  }
  return parsed.data;
}

export const env = loadEnv();
