# Techsoul — Architecture

How the code is organized and the rules that keep it consistent. Product decisions live in
[TECHSOUL_BLUEPRINT.md](TECHSOUL_BLUEPRINT.md); this document explains where they are implemented.

## 1. Shape of the system

A **modular monolith** (v1 §19.1): one Next.js 16 application, one PostgreSQL database, one
S3-compatible bucket, one SMTP sender.

```
Browser ──► proxy.ts ──► app/ (routes: pages, server actions, route handlers)
                              │  calls only
                              ▼
                        modules/<module>/  (business logic)
                              │
              ┌───────────────┼────────────────┐
              ▼               ▼                ▼
        PostgreSQL       S3 storage        SMTP (email)
        (Prisma 7)       (files)           (notifications)
```

## 2. Layering rules

| Layer | Folder | May import | Never |
|---|---|---|---|
| Routes | `src/app/` | `components/`, `modules/` | Prisma (`@/lib/db`), business rules |
| UI | `src/components/` | `ui/`, pure module files, server actions | Prisma, server-only modules in client components |
| Modules | `src/modules/<m>/` | `lib/`, other modules' public functions | React components |
| Library | `src/lib/` | — | Modules |

Inside a module, files have fixed roles:

| File | Role |
|---|---|
| `rules.ts`, `constants.ts`, `schemas.ts`, `params.ts` | **Pure** logic: limits, state machines, validation, scoring. No I/O, safe in client components, unit-tested. |
| `queries.ts` | Reads for pages. |
| `service.ts` | Shared writes and helpers used inside transactions. |
| `actions.ts` | `"use server"` Server Actions. **Every export is a public endpoint**: it re-reads the session and checks permissions itself. |
| `notify.ts`, `upload.ts`, `scan.ts`… | Focused infrastructure for that module. |

## 3. Module map

| Module | Responsibility | Blueprint |
|---|---|---|
| `auth` | Sign-up, login, database sessions, verification, password reset, trust levels | C12–C13, E.8 |
| `profiles` | Profile, technical profile, avatars, activity counts | v1 §4.2 |
| `taxonomy` | Domains, problem types | v1 §3 |
| `problems` | Wizard, templates, quality checklist, secret warning, publish, moderation, revisions, resources | D.2, E.1, E.3, E.5, C10 |
| `discovery` | Explore search/filters/sort, problem cards, creator track record | v1 §7, D.3, C2 |
| `bookmarks` | Saved problems | v1 §16.1 |
| `workspace` | Participation, discussion, mentions, clarifications, activity | v1 §8, D.4 |
| `solutions` | Solution drafts, artifacts, versions, submission, sealed visibility | v1 §9, D.5, E.2, E.6 |
| `reviews` | Scorecard, decisions, appeals, close/reopen, publishing, diff | v1 §10, D.6–D.11, C11 |
| `reputation` | Ledger, tiers, badges, reliability, portfolio | E.7 |
| `notifications` | `notify()`, in-app notifications, email preference | v1 §15 |
| `dashboard` | Home, My Problems queue, Community | v1 §5.2, §16.2 |
| `jobs` | Scheduled sweeps: reminders, stale, inactivity, appeals | D.4, D.9, D.10 |
| `moderation` | Reports, removal/restore, suspension, technology suggestions, taxonomy admin | D.12, v1 §17 |
| `admin` | Staff guard, admin queries, platform metrics | v1 §17.1, C15 |
| `account` | Data export, account deletion | C12 (DPDP) |
| `files` | Storage, upload pipeline (validation + scan), download authorization, avatars | E.9 |
| `email`, `rate-limit`, `audit`, `system` | Mail, rate limits, audit log, health check | — |

## 4. Request flow example: submitting a solution

1. `app/(app)/solutions/[id]/edit/page.tsx` loads the draft through `solutions/service.getEditableVersion`.
2. `components/solutions/solution-editor.tsx` runs the checklist live using the pure `solutions/rules.evaluateSolution`.
3. Submit calls `solutions/actions.saveSolutionAction`. That action:
   - reads the session;
   - validates with Zod;
   - re-runs `evaluateSolution` on the server.
4. One transaction then does the following:
   - freezes the version (revision and terms recorded);
   - calls `transition()` (E.2 table plus a `SolutionStatusEvent`);
   - moves the problem to Under review;
   - writes the activity;
   - refreshes the counters.
5. `after(() => notify(...))` tells the creator once the response has been sent.

## 5. Cross-cutting guarantees

- **State machines are tables:** `solutions/rules.canTransition` for solutions (E.2), and `workspace/rules` plus `solutions/service.refreshReviewState` for problems (E.1). Every change is recorded.
- **History is append-only:** problem revisions, solution versions, status events, review records, the reputation ledger and the audit log.
- **Visibility:**
  - `problems/queries.getProblemForViewer` handles drafts, pending and removed problems.
  - `solutions/service.getSolutionForViewer` handles sealed solutions; staff access is audited.
  - `files/access.authorizeDownload` handles every download.
- **Files:** uploads go through one pipeline (`files/upload`): same-origin check, size limit, allowlist plus content check, malware scan. Downloads are 5-minute signed attachment URLs.
- **Idempotency:** reputation awards (unique key), reminders (notification dedupe key), seeds (stable IDs), and transition claims (`updateMany` on the expected status).
- **Removal ≠ deletion:** moderation hides content but keeps it for the record; restoring reverses the penalty.

## 6. Testing

| Kind | Where | Runs |
|---|---|---|
| Unit (pure rules, validation, content) | `src/**/*.test.ts`, `prisma/**/*.test.ts` | `npm test` |
| End-to-end, one spec per area | `e2e/*.spec.ts`, helpers in `e2e/support/` | `npm run test:e2e` (production build, Edge, Mailpit) |
