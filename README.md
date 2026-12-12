# Techsoul

A universal technical problem-solving platform: problems become workspaces, and solutions become structured, reviewable packages.

- **Product blueprint (source of truth):** [docs/TECHSOUL_BLUEPRINT.md](docs/TECHSOUL_BLUEPRINT.md)
- **Original PRD (v1):** [docs/ORIGINAL_PRD_v1.md](docs/ORIGINAL_PRD_v1.md)
- **Build progress:** [docs/PROGRESS.md](docs/PROGRESS.md)

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL 17 + Prisma 7 · Zod · Vitest · Playwright.
Local services run in Docker: PostgreSQL, SeaweedFS (S3-compatible storage) and Mailpit (email catcher).

## Getting started

Requirements: Node.js 22+ and Docker Desktop.

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # local defaults match docker-compose.yml
npm run services:up         # PostgreSQL :5433, storage :8333, Mailpit :8025
npm run storage:init        # create the storage bucket (once)
npm run db:migrate          # apply migrations
npm run db:seed             # domains, problem types, technologies, templates
npm run dev                 # http://localhost:3000
```

Useful URLs in development:

| URL | What |
|---|---|
| http://localhost:3000 | Landing page |
| http://localhost:3000/signup | Create an account (the verification email appears in Mailpit) |
| http://localhost:3000/home | Application home (requires sign-in) |
| http://localhost:3000/explore | Explore: search, filters, sorting |
| http://localhost:3000/bookmarks | Saved problems |
| http://localhost:3000/problems/new | Post a Problem (requires a verified email) |
| http://localhost:3000/my-problems | Your drafts and problems |
| http://localhost:3000/moderation | First-problem moderation queue (moderators only) |
| http://localhost:3000/admin | Administration: reports, users, problems, taxonomy, moderation history, platform metrics (staff only) |
| http://localhost:3000/about | How it works (public) |
| http://localhost:3000/styleguide | Design system reference (development only) |
| http://localhost:3000/api/health | Health check (database connectivity) |
| http://localhost:8025 | Mailpit — emails sent by the app |

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Develop, build and run |
| `npm run check` | Lint + typecheck + unit tests (run before every commit) |
| `npm run test:e2e` | Browser tests in Microsoft Edge against a production build (run `npm run build` and `services:up` first) |
| `npm run storage:init` | Create the storage bucket and check it works |
| `npm run user:role -- <email> <USER\|MODERATOR\|ADMIN>` | Grant a staff role from the command line (audited). Make the first admin this way; after that use `/admin/users`. |
| `npm run jobs` | Run the scheduled jobs once (reminders, stale problems, inactivity, unanswered appeals). Schedule every 15 minutes, or call `POST /api/internal/jobs` with `Authorization: Bearer $CRON_SECRET`. |
| `npm run services:up` / `services:down` | Start / stop local Docker services |
| `npm run db:migrate` | Create/apply a migration after editing `prisma/schema.prisma` |
| `npm run db:seed` | Seed the taxonomy (idempotent) |
| `npm run db:seed:problems -- --owner <email>` | Publish the 60 curated launch problems (Software Engineering + AI/ML) under a verified owner account. Idempotent; `--dry-run` validates only. |
| `npm run db:studio` | Browse the database |
| `npm run db:reset` | Drop, re-migrate and re-seed the local database |

## Project structure

```
docs/                     Blueprint, original PRD, progress log
prisma/                   Schema, migrations, seed (+ seed-data/)
src/
  app/
    (public)/             Landing, terms, privacy — public pages
    (auth)/               Sign up, log in, password reset, email verification, onboarding
    (app)/                Authenticated application (sidebar shell)
    api/                  Route handlers (e.g. /api/health)
    media/                Serves profile pictures from storage
  components/
    ui/                   Design-system primitives (button, form, badge, card, tabs, dialog, states…)
    layout/               App shell, navigation, logo
    auth/, profile/, problems/, workspace/, solutions/, reviews/, discovery/, reputation/, moderation/, admin/, settings/, forms/   Feature components
  config/                 Site and navigation configuration
  lib/                    env validation, db client, helpers
  modules/<name>/         Domain modules (service layer): auth, profiles, problems, workspace, solutions, reviews, discovery, bookmarks, notifications, reputation, dashboard, moderation, admin, account, jobs, files, email, rate-limit, taxonomy, audit, system
  generated/prisma/       Generated Prisma client (git-ignored)
e2e/                      Playwright end-to-end tests
tests/                    Test stubs
```

## Conventions

- **Modular monolith.** Business logic lives in `src/modules/<module>`; pages and route handlers call module services, never Prisma directly.
- **Server Actions are public endpoints.** Every exported action re-checks the session and permissions itself; never trust an argument for who the user is.
- **Notifications go through `notify()`** (`src/modules/notifications/notify.ts`): in-app always, email for important events if the user allows it, deduplicated, never throwing.
- **Every staff action is audited** (`recordAudit`), and removed content is hidden, never deleted.
- **Validate every input with Zod** and enforce permissions on the server.
- **Design tokens only.** Use `bg-surface`, `text-muted`, `border-border`, `text-accent` and friends — no raw hex values. Build screens from `src/components/ui`.
- **Taxonomy is data.** Domains, problem types and technologies live in the database, never hardcoded in components.
- **Cache Components is on.** Request-time data (database reads, cookies, headers) must sit inside a `<Suspense>` boundary.
- **Never execute uploaded code** on the application server. Uploads are checked by extension *and* content (`src/modules/files/validation.ts`) and downloaded only through short-lived signed URLs.
- **Problem rules live in pure modules** (`quality.ts`, `secrets.ts`, `template-fields.ts`) so the UI, server actions and tests share them.
- **Auth checks live on the server.** `src/proxy.ts` only does a quick redirect; every page and action checks the session itself through `getCurrentUser()` / `requireUser()` in `src/modules/auth/dal.ts`.
