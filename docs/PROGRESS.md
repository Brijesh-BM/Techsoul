# Techsoul — Build Progress

Tracks each phase against [TECHSOUL_BLUEPRINT.md](TECHSOUL_BLUEPRINT.md) (Part E.11).

| Phase | Status |
|---|---|
| 0 — Foundation | ✅ Complete (10 Dec 2026) |
| 1 — Auth & Profiles | Next |
| 2 — Problem creation | — |
| 3 — Discovery | — |
| 4 — Workspace | — |
| 5 — Solutions | — |
| 6 — Review | — |
| 7 — Notifications, dashboards, reputation | — |
| 8 — Admin & security | — |

---

## Phase 0 — Foundation ✅

**Completion condition (v1 §24):** the application runs, the design system is consistent, and the base architecture is ready.

### Delivered
- **Project:** Next.js 16.5 (App Router, Cache Components, Partial Prefetching), React 19, TypeScript, Tailwind CSS 4, ESLint, Vitest.
- **Local services (Docker Compose):** PostgreSQL 17 (port 5433), SeaweedFS S3-compatible storage (8333), Mailpit (1025 / UI 8025).
- **Database:** Prisma 7 with the `pg` driver adapter. First migration `init_foundation`:
  - `Domain` (with launch status FEATURED / STANDARD / EARLY_ACCESS — Blueprint C4)
  - `Category` (problem types, v1 §6.1)
  - `Technology` + `DomainTechnology`
  - `AuditLog`
- **Seed:** 8 domains (Software Engineering and AI/ML featured), 12 problem types, 97 technologies. Idempotent.
- **Architecture:** module service layer (`src/modules/taxonomy`, `audit`, `system`); validated server environment (`src/lib/env.ts`); single Prisma client (`src/lib/db.ts`); `recordAudit()` utility.
- **Design system (v1 §21):** tokens for the white / near-black / gray palette with one green accent, Geist Sans and Geist Mono, small radii, minimal shadows. Components:
  - Button / ButtonLink, Input, Textarea, Select, Checkbox, Field
  - Badge, Tag, Problem and Solution status badges (all statuses from Blueprint E.1 and E.2)
  - Card, Avatar, Tabs (accessible), Dialog (native), EmptyState, Alert, Skeleton, Spinner, PageHeader
- **Layout:** public layout (landing, log in, sign up) and app shell (desktop sidebar in v1 §5.1 order, mobile top bar and drawer, "Post a Problem" always visible). Includes skip link, focus styles and reduced-motion support.
- **Pages:**
  - The landing page renders the domain list live from the database.
  - Each navigation section shows an honest "Arrives in Phase N" state (no mock buttons).
  - `/styleguide` shows every component (development only).
  - Global not-found, error and loading states.
- **Operations:** `/api/health` returns 200 with database "ok", or 503 "degraded" when the database is unreachable. Baseline security headers are set, and the `X-Powered-By` header is removed.

### Verified
- `npm run lint`, `npm run typecheck` and `npm test` (7 tests) pass, and `npm run build` succeeds.
- Production server checks:
  - All routes return 200.
  - Unknown routes return 404, and `/styleguide` returns 404 in production.
  - Security headers are present.
  - Health reports 503 when PostgreSQL is stopped and 200 after it restarts.
- Visual check (headless Edge): the landing page and app shell look right on desktop, and the mobile layout works.

### Deviations from the blueprint
- **SeaweedFS instead of MinIO for local storage.** MinIO no longer publishes public Docker images. The app talks to storage only through the S3 API, so production can use any S3-compatible service. Blueprint E.10 is updated.
- **Prisma CLI pinned to 7.10.1 (stable).** The npm `latest` tag currently points to an 8.0 release candidate.
- **npm override `effect@^3.22.6`.** This patches a high-severity advisory in a Prisma CLI dependency (development only). `npm audit` reports 0 vulnerabilities.
