# Techsoul — Build Progress

Tracks each phase against [TECHSOUL_BLUEPRINT.md](TECHSOUL_BLUEPRINT.md) (Part E.11).

| Phase | Status |
|---|---|
| 0 — Foundation | ✅ Complete (10 Dec 2026) |
| 1 — Auth & Profiles | ✅ Complete (10 Dec 2026) |
| 2 — Problem creation | Next |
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

---

## Phase 1 — Accounts & Profiles ✅

**Completion condition (v1 §24):** users can register, log in, create profiles and view profiles.

### Delivered
- **Accounts:** sign up with full name, username, email and password, plus the 18+ confirmation and terms acceptance (Blueprint B.13, C12). The accepted terms version is stored.
- **Sign-in and sessions:**
  - Log in and log out.
  - 30-day sliding sessions stored in the database.
  - "Log out of other devices" in Settings, and every session is signed out after a password reset.
  - Protected pages redirect to `/login?next=…`; only same-site paths are allowed after login, which blocks open redirects.
- **Passwords:**
  - Argon2id hashing.
  - At least 10 characters, with common passwords and passwords containing the email name rejected.
  - Forgot / reset password with single-use links that expire after 1 hour.
  - Change password in Settings.
  - A "password changed" notification email.
- **Email verification (C13):**
  - A single-use link valid for 24 hours; verifying raises trust level 0 → 1 (E.8).
  - A banner and resend button until the email is verified.
  - Emails go through SMTP (Mailpit locally).
- **Abuse protection:** PostgreSQL-backed rate limits.

  | Action | Limit |
  |---|---|
  | Sign-up | 5 per hour per IP |
  | Log in | 30 per 15 min per IP, and 10 per 15 min per email |
  | Verification email resend | 3 per hour |
  | Password reset | Limited per IP and per email |
  | Avatar upload | 10 per hour |

  The login error is the same whether or not the account exists, and response timing is equalized the same way. Password-changing actions are recorded in the audit log.
- **Onboarding (C14):** a 3-step wizard (your skills → how Techsoul works → get started) that can be skipped.
- **Profiles (v1 §5.9):**
  - Public profile at `/u/<username>`: name, username, picture, headline, location, member-since date, experience, links, technical domains, technologies, skills, platform activity (zero until later phases) and the Reward placeholder.
  - The email address is never shown. Location and links can be hidden.
  - Edit page with three sections: picture, basic information, technical profile.
- **Profile pictures:**
  - The file type is checked by content, not by file name (PNG, JPEG or WebP, max 2 MB).
  - Every picture is re-encoded to a 256×256 WebP, which removes EXIF and GPS data.
  - Stored in S3 storage under a random name and served with `nosniff` and a locked-down Content-Security-Policy.
- **Draft Terms and Privacy pages**, clearly marked as drafts pending legal review.
- **Database:** migration `accounts_profiles` adds User, UserProfile, UserDomain, UserTechnology, UserSkill, Session, EmailVerificationToken, PasswordResetToken and RateLimitBucket.

### Verified
- `npm run lint`, `npm run typecheck` and `npm test` (45 unit tests) pass, and `npm run build` succeeds.
- `npm run test:e2e` runs 8 Playwright tests in Microsoft Edge against the production build, reading real emails from Mailpit. All 8 pass. They cover:
  - Protected-page redirect.
  - Sign-up → onboarding → home.
  - Email verification, including that a link can't be reused.
  - Profile edit.
  - Picture upload: the output is 256×256 WebP with no EXIF, and a disguised SVG is rejected.
  - Public profile view; the email is not shown.
  - Logout, wrong password, and open-redirect protection.
  - Forgot / reset password; the old password no longer works.
  - Change password.
  - Login rate limiting.
- Visual check of sign-up, onboarding, profile, edit profile, settings and mobile layouts.
- **Bug found and fixed by the E2E tests:** in onboarding, React reused the "Continue" button as the "Finish" submit button mid-click, so the last "Continue" submitted the form. "Back" had the same problem with "Skip". Fixed by giving each button its own key.

### Deviations from the blueprint
- **In-house database sessions instead of Auth.js.** Auth.js cannot use database sessions with email-and-password sign-in, and "log out of all devices" and instant suspension (Phase 8) need them. The design follows the widely used Lucia pattern. Blueprint E.10 is updated.
- **Profile-picture storage moved forward from Phase 5**, because profiles need pictures. It uses the same storage layer the solution files will use.
- **Terms and Privacy are drafts.** They must be reviewed by a lawyer before public launch (Part F).
