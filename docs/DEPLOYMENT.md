# Techsoul Production Deployment Guide

A concise checklist for deploying Techsoul cleanly with real verification, GitHub API limits, and safe file uploads.

## 1. Required Services

- **PostgreSQL 17** (managed or containerized)
- **S3-compatible object storage** (Cloudflare R2, AWS S3, Backblaze B2, or SeaweedFS)
- **Transactional SMTP** (Resend, Postmark, AWS SES, or Mailgun)
- **ClamAV sidecar** (optional for small betas, **required** in production unless `ALLOW_UNSCANNED_UPLOADS=true` is set intentionally for local testing)

## 2. Environment Variables

Copy `.env.example` and configure:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXT_PUBLIC_APP_URL` | Canonical HTTPS URL (enables HSTS & secure cookies) |
| `S3_*` | Bucket endpoint, region, name, and credentials |
| `SMTP_*` / `EMAIL_FROM` | Outgoing transactional email |
| `CRON_SECRET` | 24+ char secret for `POST /api/internal/jobs` (scheduled every 15 min) |
| `GITHUB_TOKEN` | Read-only token (raises GitHub API limit from 60 → 5,000 req/hr) |
| `GITHUB_CLIENT_ID` / `SECRET` | Enables "Continue with GitHub" OAuth |
| `CLAMAV_HOST` | `host:port` for ClamAV `INSTREAM` scanning |
| `RUNNER_MODE` | `off` (default), `docker`, or `remote` |
| `RUNNER_URL` / `RUNNER_SECRET` | Required when `RUNNER_MODE=remote` |

## 3. Running the Isolated Challenge Runner (Recommended)

Never execute untrusted user code inside the Next.js web container. Run the standalone worker on a dedicated small VPS (1 vCPU, 1–2 GB RAM) with Docker installed:

```bash
# Pull the base images once
docker pull node:22-alpine
docker pull python:3.12-alpine

# Start the authenticated worker
RUNNER_SECRET="<strong-secret-min-16-chars>" PORT=8090 npx tsx scripts/runner-worker.ts
```

Then set on your web app:

```env
RUNNER_MODE=remote
RUNNER_URL=https://runner.your-domain.com
RUNNER_SECRET=<same-secret>
```

Each run executes inside an ephemeral container with:
- `--network=none`
- `--memory=256m --memory-swap=256m --cpus=0.5 --pids-limit=64`
- `--read-only` mount of canonical test files (solvers cannot tamper with tests)
- `--security-opt=no-new-privileges --user=65534:65534`
- `PYTHONDONTWRITEBYTECODE=1` for Python runs and forced container removal on timeout (`docker rm -f`)

> **Important:** Run `scripts/runner-worker.ts` directly on the Docker host VPS (not inside a nested container with a mounted Docker socket unless `TMPDIR` matches the host path). Keep reference solutions and hidden grading tests backed up in a separate **private** Git repository.

## 4. Scheduled Jobs

Call `POST /api/internal/jobs` every 15 minutes with `Authorization: Bearer $CRON_SECRET`.
Overlapping calls are safely serialized via a PostgreSQL advisory lock held on a dedicated single `pg.Client` connection.

## 5. Seed Practice Challenges

```bash
npm run db:deploy
npm run db:seed
npm run db:seed:challenges -- --owner you@yourteam.com
```

## 6. Embeddable Badges

Users can embed live verified proof badges in their GitHub README or portfolio:

```markdown
![Techsoul Verified](https://your-domain.com/api/badges/<username>)
```
