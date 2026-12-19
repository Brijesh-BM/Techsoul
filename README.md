# Techsoul

A universal technical problem-solving platform: problems become workspaces, and solutions become structured, reviewable packages.

- **Product blueprint (source of truth):** [docs/TECHSOUL_BLUEPRINT.md](docs/TECHSOUL_BLUEPRINT.md)
- **Original PRD (v1):** [docs/ORIGINAL_PRD_v1.md](docs/ORIGINAL_PRD_v1.md)
- **Build progress:** [docs/PROGRESS.md](docs/PROGRESS.md)
- **Architecture (modules, rules, data flow):** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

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

## GitHub (optional)

"Continue with GitHub" appears once an OAuth app is configured:

1. On github.com open **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Set the callback URL to `<NEXT_PUBLIC_APP_URL>/api/auth/github/callback` (locally `http://localhost:3000/api/auth/github/callback`).
3. Put the client ID and a new client secret in `.env` as `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, then restart.

Issue import and pull request snapshots need no setup. They read public repositories without a token, so GitHub's limit of 60 requests an hour per server address applies.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Develop, build and run |
| `npm run check` | Lint + typecheck + unit tests (run before every commit) |
| `npm run test:integration` | Real server actions against a local test database (`techsoul_test`, created automatically; needs `services:up`) |
| `npm run test:e2e` | Browser tests in Microsoft Edge against a production build (run `npm run build` and `services:up` first) |
| `npm run storage:init` | Create the storage bucket and check it works |
| `npm run user:role -- <email> <USER\|MODERATOR\|ADMIN>` | Grant a staff role from the command line (audited). Make the first admin this way; after that use `/admin/users`. |
| `npm run jobs` | Run the scheduled jobs once (reminders, stale problems, inactivity, unanswered appeals). Schedule every 15 minutes, or call `POST /api/internal/jobs` with `Authorization: Bearer $CRON_SECRET`. |
| `npm run services:up` / `services:down` | Start / stop local Docker services |
| `npm run db:migrate` | Create/apply a migration after editing `prisma/schema.prisma` |
| `npm run db:seed` | Seed the taxonomy (idempotent) |
| `npm run db:seed:problems -- --owner <email>` | Publish the 60 curated launch problems (Software Engineering + AI/ML) under a verified owner account. Idempotent; `--dry-run` validates only. |
| `npm run db:seed:challenges -- --owner <email>` | Publish the 15 practice challenges, each with its code and failing tests attached as a zip. Needs storage running. Idempotent; `--dry-run` validates only. |
| `npm run challenges:verify` | Check that every practice challenge still fails as written (needs Python 3.10+ or Docker for the AI/ML ones). |
| `npm run db:studio` | Browse the database |
| `npm run db:reset` | Drop, re-migrate and re-seed the local database |

## Project structure

```
techsoul/
├── docs/                       Product and engineering documents (start at docs/README.md)
├── prisma/
│   ├── schema.prisma           Data model (Blueprint E.4)
│   ├── migrations/             One folder per change, applied in order
│   ├── seed.ts                 Taxonomy, templates, licenses (npm run db:seed)
│   ├── seed-problems.ts        Launch content (npm run db:seed:problems)
│   ├── seed-challenges.ts      Practice challenges (code in challenges/)
│   └── seed-data/
│       ├── taxonomy.ts         Domains, problem types, technologies
│       ├── templates.ts        Domain templates (E.5)
│       ├── licenses.ts         License catalog (C3)
│       └── launch/             60 starter problems: software-engineering.ts, ai-ml.ts
├── scripts/                    Operational CLIs: storage-init, set-role, run-jobs
├── src/
│   ├── app/                    Routes only (Next.js App Router) — no business logic
│   │   ├── (public)/           Landing, about, terms, privacy
│   │   ├── (auth)/             Sign up, log in, password reset, verify email, onboarding
│   │   ├── (app)/              Signed-in shell: home, explore, problems, solutions,
│   │   │                       my-*, bookmarks, community, notifications, profile,
│   │   │                       settings, moderation, admin/*
│   │   ├── api/                Route handlers: files, uploads, health, export, jobs
│   │   ├── media/              Profile pictures from storage
│   │   └── robots.ts, sitemap.ts
│   ├── components/
│   │   ├── ui/                 Design system: buttons, forms, badges, tabs, states, icons…
│   │   ├── layout/             App shell, navigation, account menu
│   │   └── <feature>/          auth, profile, problems, workspace, solutions, reviews,
│   │                           discovery, reputation, moderation, admin, settings, forms
│   ├── modules/<module>/       Business logic, one folder per domain module (see ARCHITECTURE.md)
│   │                           rules.ts (pure) · queries.ts (reads) · service.ts · actions.ts
│   ├── lib/                    env, db client, crypto, request and form helpers
│   ├── config/                 Site and navigation configuration
│   ├── proxy.ts                Optimistic auth redirects and session refresh
│   └── generated/prisma/       Generated Prisma client (git-ignored)
├── e2e/                        Playwright specs, one per product area
│   └── support/                Test helpers, Mailpit client, global setup
├── tests/stubs/                Unit-test stubs (server-only)
└── docker-compose.yml          PostgreSQL, SeaweedFS (S3), Mailpit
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
