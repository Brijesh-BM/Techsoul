# Techsoul — Build Progress

Tracks each phase against [TECHSOUL_BLUEPRINT.md](TECHSOUL_BLUEPRINT.md) (Part E.11).

| Phase | Status |
|---|---|
| 0 — Foundation | ✅ Complete (10 Dec 2026) |
| 1 — Auth & Profiles | ✅ Complete (10 Dec 2026) |
| 2 — Problem creation | ✅ Complete (10 Dec 2026) |
| 3 — Discovery | ✅ Complete (11 Dec 2026) |
| 4 — Workspace | ✅ Complete (11 Dec 2026) |
| 5 — Solutions | ✅ Complete (11 Dec 2026) |
| 6 — Review | ✅ Complete (11 Dec 2026) |
| 7 — Notifications, dashboards, reputation | ✅ Complete (11 Dec 2026) |
| 8 — Admin & security | ✅ Complete (11 Dec 2026) |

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

---

## Phase 2 — Problem Creation ✅

**Completion condition (v1 §24):** users can create complete structured problems with attachments and domain-specific details.

### Delivered
- **Post a Problem wizard (Blueprint D.2):** five steps with a progress bar.
  1. **Problem type:** 12 type cards, then a primary domain (suggested from the type, changeable) and up to 15 technology tags.
  2. **Describe:**
     - Title (15–150 characters) with a live **similar-problems panel**.
     - Summary (30–280 characters).
     - "What is the problem?" in a Markdown editor with Write/Preview.
     - Current vs expected behavior, and "What have you already tried?" (required, including AI tools — C5).
     - Constraints, difficulty, and a required **estimated effort** (C2).
  3. **Domain details:** fields from the domain's **template** (E.5), rendered generically from JSON — 8 templates seeded, one per domain, following v1 §6.3. **Cybersecurity** (the type, or anything in the security domain) also requires an authorization and scope statement plus a confirmation.
  4. **Outcome, criteria and resources:**
     - Expected outcome.
     - 1–10 **acceptance criteria** (the future review scorecard).
     - Help level. **Complete implementation** is locked until trust level 2.
     - Optional deadline.
     - File and link resources.
  5. **Preview and publish:**
     - The real problem page as preview.
     - **Automatic quality checklist:** required items block publishing; suggestions don't.
     - **Secret warning** for API keys, tokens, private keys, passwords and connection strings.
     - Confirmation of the guidelines and license terms.
- **Drafts:**
  - Saved at every step and **autosaved** 2.5 s after typing stops.
  - Can be resumed from My Problems.
  - Deletable until first published, with a confirmation.
- **First-post moderation (C10):**
  - A user's first problem becomes `PENDING_REVIEW`; after one approval, later problems publish directly. Moderators and admins publish directly.
  - The moderation queue (`/moderation`) lists problems oldest first. The moderator approves, or returns the problem to draft with feedback from a kind template; the feedback must replace the template's placeholder.
  - The creator is emailed on approval and on return, and can withdraw a pending problem to keep editing it.
- **Publishing (D.2):**
  - The status becomes `OPEN`.
  - **Requirement revision 1** is stored (E.3).
  - A `PROBLEM_CREATED` activity is recorded, and so is an audit entry.
  - PostgreSQL full-text search indexes the problem automatically (a generated `tsvector` column).
- **Editing a live problem (v1 §6.5, E.3):**
  - All sections on one page, with a required "What changed?" summary.
  - A real change creates revision N+1, a `PROBLEM_UPDATED` activity and a "revision N" note on the page. Saving without changes is refused ("Nothing changed").
  - Type and domain are fixed after publishing.
- **Resources (v1 §6.2 D, E.9):**
  - Files up to 25 MB each and 100 MB per problem, at most 20 resources.
  - **Allowlist by extension *and* content check (magic bytes):**
    - Executables and installers are refused even when renamed.
    - SVGs containing scripts are refused.
    - Pickle-based model files carry a "may execute code" warning.
  - Stored under random keys.
  - **Downloads:** need a verified account (E.6) and go through an authorization check, then a **5-minute signed storage URL** that always downloads as an attachment. Links can be added with a kind and label.
- **Problem page (`/problems/[id]`):** the Overview of the workspace.
  - Shows status, type, domain, effort, difficulty, help level, deadline, technologies, creator, the Markdown description, details, authorization, outcome, criteria and resources.
  - The Solutions, Discussion and Activity tabs honestly say which phase brings them.
  - Visibility follows E.6: drafts are visible to the creator only; pending problems to the creator and moderators; public statuses to everyone.
- **Markdown safety:** raw HTML is never rendered, `javascript:` links are removed, and links are `nofollow ugc`.
- **My Problems:** drafts, pending and published problems with status badges. The full dashboard is Phase 7.
- **Trust level 2 (E.8):** recomputed when it matters (one approved problem plus an account at least 7 days old). Daily publish limits are 2 at level 1, 10 at level 2 and 20 at level 3.
- **Database:** migration `problems` adds:
  - Problem, ProblemTechnology, AcceptanceCriterion, ProblemTemplate, ProblemRevision, ProblemActivity, ProblemModeration, FileObject, ProblemResource.
  - Enums for status (E.1), difficulty, effort, help level, visibility and resource kind.
- **Tooling:** `npm run user:role -- <email> <ROLE>` grants the moderator or admin role (audited) until the admin area exists.

### Verified
- `npm run lint`, `npm run typecheck` and `npm test` (81 unit tests) pass, and `npm run build` succeeds.
- `npm run test:e2e`: 9 Playwright tests in Edge, all passing. The new Phase 2 test runs two users end to end:
  - All five wizard steps, autosave included.
  - Upload rules: a renamed `.exe` is refused and a log is accepted.
  - Secret warning and Markdown XSS safety.
  - First-post moderation: return with feedback, re-submit, approve, with both emails checked in Mailpit.
  - A pending problem is invisible to the public (not-found page, `noindex`, no content in the HTML).
  - Signed-out visitors can't download; verified users get a 5-minute signed attachment URL.
  - Live edit: "Nothing changed", then revision 2.
  - Similar-problems panel, direct publishing of a second problem, and My Problems.
- Visual check of every wizard step, the preview, the moderation panel, the problem page (desktop and mobile) and My Problems.
- Bugs found by the tests and fixed:
  - PostgreSQL reorders JSON keys, so the "did anything change?" check saw changes that didn't exist. This also re-versioned templates on every seed run. Both now compare JSON with sorted keys.
  - A timing flaw in the Phase 1 login rate-limit test.

### Deviations and deferrals
- **Notifications deferred to the phases that build them:**
  - "Notify users whose interests match" on publish → Phase 7 (notifications).
  - "Notify participants when requirements change" → Phase 4 (participation). Revisions are already recorded, so nothing changes silently.
  - Moderation emails are sent now.
- **Suggesting new technology tags** (D.2 step 1, moderated) is deferred to the admin area (Phase 8); for now creators pick from the 97 seeded technologies.
- **Malware scanning** stays in Phase 8 as planned (E.9). Files that pass the allowlist and content check are marked `CLEAN`; flagged files can never be downloaded.
- **SVG:** unsafe SVGs are refused rather than sanitized — simpler and stricter.
- **Uploads go through the app** (a route handler; files up to 25 MB are held in memory) rather than direct-to-storage uploads. This keeps validation in one place; it can move to presigned uploads if load requires.
- **Hidden problems return the not-found page with HTTP 200** because the page streams (Cache Components). The page is marked `noindex` and its content is never sent.
- The **Resources** tab of the workspace is shown inside Overview until the workspace phase (4).

---

## Phase 3 — Discovery ✅

**Completion condition (v1 §24):** users can discover, search, filter and bookmark problems.

### Delivered
- **Explore (`/explore`, public):**
  - **Search (v1 §7.2):** PostgreSQL full-text search over title, summary and description, combined with technology, domain and problem-type names. "Best match" ranking is used when searching.
  - **Filters (v1 §7.3, E.11):** domain, problem type, technology, status, difficulty, **effort** and **help needed**, and date posted.
    - Status options: open, resolved, closed, or all public.
    - On phones the filter panel starts collapsed unless filters are active.
  - **Sorting (v1 §7.4):** newest, recently active, most discussed, most solutions, recently updated, and **needs solutions**.
  - **Shareable URLs:** everything is carried in the address bar, short and with defaults left out. Invalid values fall back to defaults instead of failing.
  - **Works without JavaScript:** the form is a plain GET form; with JavaScript it navigates client-side.
  - Pagination of 20 per page, and clear empty states ("No problems match" offers to include all statuses or clear the filters).
- **Cold-start boost (D.3):**
  - A **"Needs a first solution"** strip on the unfiltered Explore page shows open problems with no solutions, least-attended and longest-waiting first.
  - Cards carry a "Needs a first solution" badge.
  - The "Needs solutions" sort applies the same rule.
- **Problem cards (v1 §7.1):**
  - Content: status, domain, type, title, summary, technologies, difficulty, effort, help level, and participant, solution and comment counts.
  - Creator, age, and the **creator track-record chip** (C2): "New creator", "N problems posted", or "Accepts N%" once problems are finished, with the detail on hover and for screen readers.
  - The chip also appears on the problem page and on the profile.
- **Bookmarks (v1 §16.1):**
  - Save or unsave from cards and the problem page. The change shows instantly and is rolled back if the server refuses.
  - Signed-out visitors are sent to log in and back.
  - The `/bookmarks` page lists saved problems.
  - Allowed from trust level 0 (E.8), rate-limited, and only public problems can be saved. Bookmarking is not participation and notifies nobody.
- **Search engines (C16):**
  - Public problems get their real title, summary, canonical URL and Open Graph tags. Drafts, pending and removed problems get `noindex` and reveal nothing.
  - `sitemap.xml` lists public problems only; `robots.txt` keeps crawlers out of private areas and the API.
- **Profile:** "Problems created" now counts the user's public problems.
- **Database:** migration `discovery`:
  - Adds `Bookmark`.
  - Adds `revisedAt` (for "recently updated") and counters `participantCount`, `solutionCount` and `commentCount` on Problem, with sort indexes. The counters are maintained from Phases 4–5, when participants, comments and solutions exist.

### Verified
- `npm run lint`, `npm run typecheck` and `npm test` (90 unit tests) pass, and `npm run build` succeeds.
- `npm run test:e2e`: 10 Playwright tests in Edge, all passing. The new discovery test inserts its own problems and checks:
  - Default search shows open problems only; `status=all` adds resolved ones; drafts never appear.
  - The search box and dropdowns update the URL, and "Clear" resets it.
  - Domain, type, difficulty, help, date and status filters.
  - Matching by technology name alone.
  - The "most discussed", "needs solutions" and "newest" sorts.
  - The track-record chip on cards and the profile.
  - The signed-out bookmark redirect, then save → Bookmarks page → problem page → unsave.
  - Metadata for browsers and for HTML-only bots.
  - The sitemap excludes drafts, `robots.txt` is correct, and draft pages are `noindex`.
- Visual check of Explore (filtered, empty and mobile), the problem page with Save, and Bookmarks.
- **Bug found and fixed by the tests:** typing a first search kept the "Newest" sort instead of switching to "Best match".

### Deviations and notes
- **Counts are zero until later phases.** Participant, solution and comment counts (and the sorts that use them) show 0 until Phases 4–5 fill them. The columns and sorting are in place now.
- **Track record:** median time to first review isn't shown yet (it needs reviews, Phase 6). The acceptance rate counts resolved problems against problems closed without a solution.
- **Metadata streaming:** Next.js 16 streams page metadata into the body for browsers and JavaScript-running crawlers such as Googlebot. HTML-only bots (link previews) get it in `<head>`. This is the framework's documented default; the test checks both.
- "Matching your skills" recommendations and "Recently active" on Home belong to the dashboards (Phase 7).

---

## Phase 4 — Workspace ✅

**Completion condition (v1 §24):** each problem has a usable workspace with participation, discussion, resources and an activity history.

### Delivered
- **Workspace tabs (v1 §8.1):** Overview · Solutions · Discussion · Resources · Activity.
  - Linkable with `?tab=`; the active tab is kept in the URL.
  - The Solutions tab says it arrives in Phase 5.
- **Participation (v1 §8.3, D.4):**
  - **"I'm interested"** follows the problem and its updates without counting as working.
  - **"Start working"** declares a non-exclusive attempt with an optional estimated delivery date and a planned-approach note that **only the creator sees**.
  - Participants can update their plan, **stop working** (they keep following) or unfollow. Rows are never deleted.
  - The panel shows "N people working · M interested"; the Overview lists who is working, with start date and estimate.
  - **Status rule (E.1):** the first attempt moves the problem from Open to In progress, and it returns to Open when nobody is working any more.
  - **Inactivity (D.4):** 21 days without activity (comments count) drops an attempt from the working count, never deleting it. The solver sees an "I'm still working" button.
  - A solver whose problem changed after they started sees "The requirements changed since you started".
- **Discussion (v1 §8.5):**
  - Comments, **questions** and **suggestions**, with one level of replies.
  - Markdown, rendered safely as in Phase 2.
  - **@mentions** link to profiles, only for people who exist and never inside code.
  - Authors can edit (marked "edited") and delete their own comments. Deleted comments disappear, or leave a "deleted" placeholder when they have replies.
  - "Creator" and "Working" badges on authors.
  - A verified account is required (E.8), with 20 comments a day at trust level 1 and more at higher levels.
- **Clarifications (D.4, E.3):**
  - The creator can **pin any comment as a clarification**. It appears on the Overview under "Clarifications" and **becomes part of the requirements**: pinning or unpinning creates a new revision, since the revision snapshot now includes clarifications.
  - Pinned comments can't be edited or deleted.
- **Notifying followers (D.4):** when requirements change (live edit, pin, unpin), everyone interested or working gets a "Requirements updated" email with the change summary. Emails are sent after the response, so the creator isn't kept waiting. This was deferred from Phase 2 and is now done.
- **Resources tab (v1 §8.6):** creator resources, separate from solver deliverables. Downloads keep the Phase 2 rules.
- **Activity timeline (v1 §8.7):** published, requirements updated (with revision and summary), started and stopped working, discussion started (with excerpt), clarification pinned and unpinned.
- **Counters:** participant and comment counts are kept exact in the same transaction, so Explore cards and the "most discussed" sort now show real numbers.
- **Database:** migration `workspace` adds `WorkspaceParticipant`, `Comment`, `Clarification` and five activity types.

### Verified
- `npm run lint`, `npm run typecheck` and `npm test` (98 unit tests) pass, and `npm run build` succeeds.
- `npm run test:e2e`: 11 Playwright tests in Edge, all passing. The new workspace test uses four users (creator, two solvers, a visitor) and checks:
  - Signed-out prompts and tab URLs.
  - Interested → working with an ETA and a private plan; OPEN → IN_PROGRESS; two people working at once.
  - The plan is visible to the creator only.
  - A question with a mention; HTML in a comment is not rendered.
  - Creator reply, then pin: revision 2, the Clarifications section, "Requirements updated" emails to both solvers but not the creator, and the "changed since you started" notice.
  - Edit and delete; pinned comments are locked.
  - Stop working → back to Open; unpin → revision 3.
  - Timeline entries and card counters.
- Visual check of discussion, creator overview, the solver view, the activity tab and mobile.
- **Bugs found and fixed:**
  - Deleting a comment left its text in the public timeline excerpt. Deletes now scrub it and edits update it.
  - Excerpts stripped underscores from identifiers (`plan_cache_mode` became "plancachemode").
  - A parallel-query pattern inside transactions; queries now run sequentially.

### Deviations and notes
- **Deferred to Phase 7 (notifications and jobs):**
  - In-app notifications, mention notifications, and reply notifications.
  - The 14-day inactivity **reminder**, which needs the background job runner. Inactivity itself already applies, because it is computed from the last activity time.
- **Solutions-related rules** ("Requirements updated after submissions", reviewing against the submitted revision) arrive with solutions in Phases 5–6. Revisions are already recorded for them.
- **Interested users are shown only as a count**, not by name. Only people working are listed publicly.
- **Known upstream warning:** Prisma 7.10.1 (latest) runs some internal queries in parallel on a transaction connection, and pg 8.23 logs a deprecation warning about it. It is harmless on pg 8, which `package.json` pins with `^8`; re-check when Prisma updates.

---

## Phase 5 — Solutions ✅

**Completion condition (v1 §24):** solvers can submit structured, multi-artifact, versioned solutions.

### Delivered
- **Solution editor (D.5, v1 §9.2):**
  - Content: title, summary, Markdown explanation (approach, decisions, limitations), and run/reproduction instructions (required for Complete Implementation).
  - A **criteria self-check** (Met / Partially / Not met plus a note for every acceptance criterion), an **AI-use disclosure** (none / assisted / substantially generated) and a **license for acceptance** (MIT default; CC BY 4.0, Apache-2.0 or the creator-only license), each explained in plain words.
  - A live **submission checklist** using the same rules the server enforces. Evidence, or a reason why there is none, is required for Technical Solution and Complete Implementation; deliverables are required for Complete Implementation.
  - The draft autosaves and is private to the solver.
  - Starting a solution also marks the solver as working (D.4).
- **Artifacts (v1 §9.1–9.3):**
  - **Uploads** (25 MB per file, 100 MB per version), **external links** and **code snippets** with a language.
  - Nine artifact families; any artifact can be marked as **evidence**.
  - Uploads share one validation path with problem resources (`src/modules/files/upload.ts`), including a malware-scan hook.
- **Submitting (D.5):**
  - Status becomes Submitted, with the server timestamp, the requirement revision answered and the terms version stored (E.3, E.6).
  - The problem moves to Under review (E.1), the activity is recorded, and the creator gets an email.
  - Daily limits by trust level (E.8).
- **Sealed visibility (E.6):**
  - Contents (all versions, artifacts, downloads) are visible only to the solver, the problem creator and staff.
  - Everyone else sees a stub: solver, title, date, status and artifact count.
  - Drafts are the solver's only. Published solutions (Phase 6) become public.
- **Versions (v1 §9.4, D.7):**
  - Submitted versions are read-only.
  - **Create revision** copies the latest version into an editable draft, keeping artifacts and self-check, and needs a change note.
  - A version picker shows every version.
- **Status machine (E.2)** as a tested transition table, with every change written to `SolutionStatusEvent` and shown as a status history.
- **Withdraw** at any time before acceptance; discarding a never-submitted draft deletes it and its files.
- **Pages:**
  - The workspace **Solutions** tab: your own solution, solution cards, and the self-check summary for the creator.
  - `/solutions/[id]` (detail) and `/solutions/[id]/edit` (editor).
  - **My Solutions**: needs attention, waiting for review, finished.
- **Notifications groundwork:** one `notify()` entry point (email for now; Phase 7 adds in-app).
- **Database:** migration `solutions` adds License (seeded: MIT, CC-BY-4.0, Apache-2.0, CREATOR-ONLY), Solution, SolutionVersion, SolutionArtifact, CriterionAssessment and SolutionStatusEvent. Criterion text is copied into assessments, so later requirement edits never rewrite history.

### Verified
- 105 unit tests, including the E.2 transition table and the submission checklist. Lint, typecheck and build are clean.
- 12 Playwright tests, all passing. The new solutions test checks:
  - Start → private draft and autosave.
  - Snippet, link and evidence upload; a renamed `.exe` is refused.
  - The checklist gates submitting, and the confirmation is required.
  - Submit → Under review, with an email to the creator.
  - Sealed visibility: another user sees a stub and a 404 on the solution and its file; the creator sees the self-check and downloads.
  - Withdraw, with the status history.

### Notes
- One solution per solver per problem; improvements are new versions of it. Many solvers can each submit their own (v1 §8.3).

---

## Phase 6 — Review ✅

**Completion condition (v1 §24):** creators can review, request changes, reject and accept; accepted solutions are clearly identified and problems resolve.

### Delivered
- **Review (D.6):**
  - Opening a submitted or revised solution marks it **Under review** and tells the solver.
  - The creator fills a **scorecard** (Met / Partially / Not met plus a comment per criterion), shown next to the solver's self-check. The scorecard uses the **criteria the version was submitted under** (E.3); a notice appears when requirements changed after submission.
  - **Decisions:**

    | Decision | Requires |
    |---|---|
    | Accept | Complete scorecard |
    | Request changes | Written feedback |
    | Reject | 30+ characters of feedback and at least one "Not met" (C11) |

  - Every decision is a `Review` record, shown to the solver and creator.
- **Revisions (D.7):** the solver creates v(n+1) from the feedback and must add a change note; resubmitting makes the solution **Revised**. A **"What changed" view** shows a line diff of explanation and instructions, artifacts added or removed, and scorecard changes.
- **Acceptance (D.8):**
  - Solution **Accepted**, problem **Resolved**, and the **license grant frozen** in the review (id, name, summary, URL, date).
  - Every other pending solution becomes **Not selected**, with a kind email; honorable mentions are kept.
  - An **"Accepted solution" banner** on the problem shows the title and summary to everyone (C16); the full content stays private unless published.
  - Activity: solution accepted, problem resolved.
- **Honorable mention** for any submitted, non-accepted solution, with an optional note (+25 reputation, given once).
- **Appeals (D.10):**
  - One per solution, within 7 days of a rejection, with a reason of 30+ characters.
  - The creator **upholds**, **requests changes instead** or **accepts**, with a written response; recorded in history and the timeline.
- **Close and reopen (D.11, E.1):** close with a reason (solved elsewhere, no longer needed, requirements changed, other); pending solutions become Not selected and their solvers are told. Closed problems can be reopened.
- **Publishing (D.8.6):** after resolution or closing, accepted and not-selected solvers can **publish** (default private). Published solutions are readable by anyone; review feedback stays private.
- **Compare view (D.6):** 2–3 solutions side by side, with a criteria matrix (self-check vs. your score), artifacts, evidence, AI use and license.
- **E.1 review state:** a problem is Under review while any solution waits (submitted, under review, revised, appealed). Otherwise it is back to In progress, or Open.
- **Reputation ledger (E.7) started early:**
  - `ReputationEvent` rows with a unique key, so every award is idempotent.
  - Awards: accepted +100 (solver), resolved +15 (creator), honorable mention +25, published +10.
- **Profile activity:** real counts of solutions submitted, accepted solutions and discussion replies.
- **Database:** migrations `review` (Review, Appeal, close fields, activity types) and `reputation` (ReputationEvent).

### Verified
- 111 unit tests, including the decision rules, the appeal window and the line and artifact diffs. Lint, typecheck and build are clean.
- 13 Playwright tests, all passing. The new review test uses five users and checks:
  - Opening a solution starts the review; request changes (feedback required, solver emailed).
  - Revision v2 with a change note → Revised; the creator sees the diff.
  - Rejection rules enforced; appeal → Appealed → upheld; a second appeal isn't possible.
  - Honorable mention, and the compare view with 3 columns.
  - Accept: scorecard required → Accepted, license grant recorded, problem Resolved, banner shown, others Not selected (mention kept), rejected solution unchanged, emails sent.
  - The public sees the summary only; after publishing, the full solution without review feedback.
  - Close with a reason → pending solution Not selected → reopen; timeline entries.
- **Security fix found during the build:** `markUnderReview` was first written to take the viewer id as an argument. Exports of a `"use server"` file are callable endpoints, so it now reads the user from the session. All other exported actions were checked.

### Deviations
- **Reopening a resolved problem within 7 days (E.1) is not offered.** Acceptance grants a license and awards reputation, and undoing those safely needs an admin flow. Closed problems can be reopened.
- **The 14-day "Awaiting creator response" badge, the 30-day stale status and unanswered appeals** need the scheduled jobs, which arrive in Phase 7.

---

## Phase 7 — Notifications, dashboards, reputation ✅

**Completion condition (v1 §24):** users are notified, have working dashboards, and the community view reflects real activity.

### Delivered
- **Notifications (v1 §15):**
  - `Notification` rows plus an unread count in the sidebar and mobile menu; the Notifications page offers open, mark read and mark all read.
  - **Events:** someone joined your problem; a comment or question on your problem; a reply to your comment; a mention; a solution submitted or revised; review started, changes requested, rejected or accepted; not selected; honorable mention; appeal opened, decided or unanswered; requirements changed; problem approved or returned; problem stale; reminders.
  - Each person is told once per event (a mention plus a question to the creator is one notification).
  - **Email** for important events, with a per-user preference in Settings; account emails always go out.
  - One `notify()` entry point, never throwing, called after the response is sent.
- **Scheduled jobs (D.4, D.9, D.10):** `npm run jobs`, or `POST /api/internal/jobs` with `Authorization: Bearer $CRON_SECRET` (disabled when unset). All steps are idempotent through notification dedupe keys and guarded updates.
  - Reminders to the creator **3 and 7 days** after an undecided submission (email at day 7).
  - **Stale** after 30 days without a review, with waiting solvers told; the creator **reactivates** with one click, which gives 30 more days.
  - **Inactivity reminder** after 14 days without activity on an attempt; problems with no active worker return to Open.
  - **Unanswered appeals** after 7 days: the rejection stands and it is recorded.
- **"Awaiting creator response" badge (D.9)** on cards and problem pages when a solution has waited 14+ days.
- **Creator track record (C2):** acceptance rate, **median time to first review** ("replies in ~N days") and problems left waiting. Closures count only if solutions had been submitted (D.11).
- **Reputation (E.7):**
  - Ledger events: accepted +100, problem resolved +15, honorable mention +25, published +10, clarification pinned +5 (others' replies), first problem approved +5.
  - **Tiers** (Newcomer → Master, with the accepted and domain requirements) and progress to the next tier.
  - **Badges** computed from data: First Solve, Domain Specialist, Reliable, Fast Reviewer, Clear Communicator.
  - **Reliability** (submitted ÷ attempts over the last 15, shown after 3 attempts).
  - The **portfolio** of accepted solutions on the profile (D.13).
- **Trust levels (E.8)** now also use reputation: ≥ 50 reputation can reach level 2; ≥ 500 with no strikes reaches level 3.
- **Dashboards:**
  - **Home (v1 §5.2, D.3):**
    - Attention counters: solutions to review, changes requested of you, drafts, unread.
    - My ongoing work (with solution status and ETA).
    - Matching your skills (your domains and technologies).
    - Needs a first solution, and recently active.
  - **My Problems:** per-problem "N to review".
  - **My Solutions:** from Phase 5.
- **Community (v1 §16.2):** recent discussions, recently resolved problems (with solver), active topics (technologies on recently active problems, linked to Explore) and top contributors over 30 days. All drawn from real activity.
- **About / How it works** public page (v1 §22), linked in the public header and footer.
- **Code hygiene:** pages no longer query the database directly. The compare and solution-editor queries moved into `modules/solutions/queries.ts`.
- **Database:** migration `notifications` (Notification, `User.emailNotifications`, activity types for stale and reactivated).

### Verified
- 117 unit tests (tiers, reliability, badges, median, track record with review speed). Lint, typecheck and build are clean.
- 14 Playwright tests, all passing. The new dashboards test checks:
  - "Joined" and "question" notifications; a mention isn't duplicated; unread badge 2 → mark all read → 0.
  - Home "1 solution to review" and My Problems "1 to review".
  - Jobs: a wrong secret gets 401. A solution backdated 31 days produces exactly 2 reminders (a second run adds none) and the day-7 email. The problem goes stale with the "Awaiting creator response" banner and the solver is emailed. Reactivate, then rerun jobs: it stays under review.
  - Accept → the solver's profile shows Contributor (100 points), the First Solve badge, the portfolio entry and 1 accepted solution. The creator's track record shows "Accepts 100% · replies in ~31 days".
  - Community lists the resolved problem and the contributor; the About page renders.
  - The email preference persists.

### Deviations
- **Badges are computed, not stored** (no `Badge` / `UserBadge` tables). They always match the data and need no backfills; storing them can come later if badges need dates.
- **"Helpful vote" (+2, E.7) is not built:** comment voting is a separate feature. All other E.7 events are in.
- **Background jobs use an idempotent sweep** run by cron (`npm run jobs` or the protected endpoint) instead of pg-boss (E.10). That is simpler to operate with the same outcome; a queue can replace it when volume needs one.

---

## Phase 8 — Admin & security ✅

**Completion condition (v1 §24, E.11):** administrators can review reports and manage the platform; permissions, file validation, private resources and the audit trail hold; legal and data-protection basics are in place.

### Delivered
- **Reporting (D.12, v1 §17.2):**
  - A **Report** button on problems, solutions, comments and profiles, offering only the reasons that fit each kind of content: spam, fake problem, abuse, malicious file, unauthorized security challenge, misleading, inappropriate, copyright, undisclosed AI.
  - You can only report what you can see. Duplicate open reports are ignored, and reports are limited to 20 a day.
- **Admin area `/admin`** (moderators and admins; others get a 404):
  - **Overview:** what needs attention (open reports, the first-problem queue, technology suggestions), the **C15 platform-health metrics** (time to first participant and first solution, % with a solution in 14 days, acceptance rate, median time to first review, resolved within 30 days as the North Star, weekly active solvers, appeals per 100 reviews) and totals.
  - **Reports:** dismiss, **remove content** (hidden from users, **kept for the record**, author −50 reputation, author and reporter notified, malicious files flagged so they can't be downloaded) or **suspend the author**. Actioned and dismissed lists, and **restore** (which reverses the penalty).
  - **Users:** search; **suspend** with a reason (signed out everywhere immediately) or reactivate. Role and **trust-level overrides** are admin-only.
  - **Problems:** every problem in any status, with restore. Removal always goes through a report, so there is always a recorded reason.
  - **Taxonomy:** domain launch status (Featured / Standard / Early access) and availability, problem-type availability, and **approving or rejecting technology suggestions**.
  - **Moderation history:** the audit log, filterable by action.
- **Technology suggestions (D.2, deferred from Phase 2):** "Can't find a technology? Suggest it" on Post a Problem. Suggestions stay unavailable until approved, and the suggester is notified.
- **Removed content** is hidden everywhere it would appear (discussion, solution lists and pages, downloads, counters, review state, Community, profile counts) but stays in the database. Staff can still open it.
- **Audited staff access (E.6):** every time a moderator or admin opens a sealed solution, an audit entry is written and a notice is shown.
- **Malware scanning (E.9, C7):** a ClamAV client (INSTREAM protocol) runs when `CLAMAV_HOST` is set, and **fails closed** if the scanner is configured but unreachable. Problem resources now use the same upload pipeline as solution artifacts.
- **Data rights (C12, DPDP):**
  - **Download my data:** a JSON export of everything, including drafts and private content, rate-limited and audited.
  - **Delete my account:** password plus typing DELETE. It erases personal data, drafts, files, bookmarks, notifications and sessions; withdraws pending solutions; and closes open problems fairly (pending solutions become Not selected). Published content stays, attributed to "Deleted user", and the account's email and username are freed.
- **Security headers:**
  - A **Content-Security-Policy**: own origin only, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`, `base-uri 'self'`.
  - Cross-Origin-Opener-Policy.
  - **HSTS** and `upgrade-insecure-requests` whenever the app URL is HTTPS.
- **Legal drafts updated:** Terms and Privacy now describe sealed solutions, the license grant, appeals, track records, moderation, AI disclosure and data rights. They are still marked as drafts pending legal review.
- **Architecture:** pages and route handlers no longer touch Prisma. Download authorization, file resources and file artifacts moved into module services.
- **Database:** migration `admin` adds Report, removal timestamps on Comment and Solution, technology suggester, and suspension and deletion details on User.

### Verified
- 132 unit tests (moderation rules and technology-name validation added). Lint, typecheck and build are clean.
- **15 Playwright tests, all passing** in about 6 minutes. The new admin test checks:
  - A non-staff user gets a 404.
  - Reporting a comment and a problem.
  - Removing the comment: hidden, kept in the database, author −50 and notified, reporter thanked.
  - Dismissing the other report; restoring the comment (penalty reversed).
  - Suspending the author (their session ends immediately), then reactivating.
  - Audit entries for remove, restore, dismiss, suspend and unsuspend.
  - Technology suggestion → approval → usable in the picker.
  - Data export (attachment, own data, 401 when signed out).
  - Account deletion: profile gone, the open problem closed and shown as "Deleted user", the old credentials rejected.
  - CSP and nosniff headers.
- The full suite was rerun with the new CSP: every earlier phase still passes.
- Visual check of the solution editor, the review panel, a resolved problem, Home, a profile with reputation, Notifications, Admin and Community.

### Deviations
- **CSP allows inline scripts.** The statically prerendered shell (Cache Components) can't carry a per-request nonce, so `script-src` keeps `'unsafe-inline'`. User content is never rendered as HTML (Markdown with raw HTML disabled), which limits the risk.
- **The ClamAV integration is not exercised in automated tests** (no daemon in the local Docker stack). Without `CLAMAV_HOST`, validated files are treated as clean, as planned for the MVP.

---

## Launch MVP status (Blueprint E.11)

**Phases 0–8 are complete.** Every item of the v1 §26 initial-release acceptance criteria is implemented and covered by the end-to-end tests:

| v1 §26 area | Where it is verified |
|---|---|
| Account and profile | `accounts.spec` |
| Problem creation (types, domains, technologies, structured description, resources, publish, edit) | `problems.spec` |
| Discovery (browse, search, filter, workspace, bookmarks) | `discovery.spec` |
| Participation and discussion (join, many participants, questions, activity) | `workspace.spec` |
| Solutions (multiple independent solutions, artifacts, links, revisions, previous versions) | `solutions.spec`, `review.spec` |
| Review and resolution (review, request changes, reject, accept, accepted solution identified, resolved) | `review.spec` |
| Administration and security (reports, permissions, file validation, private resources, logged actions) | `admin.spec`, plus sealed-access and download checks throughout |
| Visual quality (one design system, desktop and mobile, loading/empty/success/error states) | Screenshot reviews each phase |

**Before a public launch** (outside the code, from Blueprint Part F):
- Legal review of the Terms and Privacy drafts, including DPDP compliance.
- A production deployment: managed PostgreSQL, S3/R2, a transactional email provider, a ClamAV sidecar, and a cron hitting `/api/internal/jobs`.
- Seed 50–100 real problems in Software Engineering and AI/ML (C4).
- Pick launch moderators.

---

## Launch content — starter problems (Blueprint C4) ✅

**60 curated starter problems: 30 Software Engineering and 30 AI/ML.**
- **Content:** hard, context-heavy problems of the kind Techsoul is positioned for (A.3, C5), for example:
  - hydration mismatches and memory leaks;
  - wrong PostgreSQL plans and Kafka rebalance storms;
  - small-object detection, RAG over PDF tables, calibration and data leakage;
  - edge quantization and cold starts.
- **Each problem has:** real-world context with versions and numbers, current vs expected behavior, what was already tried (including AI tools), constraints, the domain-template details, and 3–5 measurable acceptance criteria.
- **Variety:** 9 problem types, 3 difficulty levels, all 4 effort sizes and all 3 help levels.
- **Composites, not copies:** problems are realistic composites of common industry problems, not any company's data. They contain no links and no credentials.

**Quality gate:** `prisma/seed-data/launch-problems.test.ts` runs every problem through the same checks as a problem posted in the UI:
- the quality checklist and the secret detector;
- template validation and the taxonomy.

It also checks for unique keys and titles, the 50–100 total, and variety.

**Seeding:** `npm run db:seed:problems -- --owner <verified email>` (or `--dry-run`).
- Problems are published exactly like real ones: revision 1, the published activity and an audit entry, with stable IDs `starter-<key>`.
- Rerunning is safe: existing starter problems are skipped.
- Without `--owner`, a clearly labelled "Techsoul Starter Problems" account is created. Nobody can sign in to it, so use `--owner` in production so someone can review solutions.

**Before launch, the owner must prepare the materials the problems mention** ("the provided dataset/script/evaluation set") and attach them as resources or links, or edit the wording. Solvers will ask for them in the discussion.

## Redesign — motion, depth and Space ✅

**Goal:** the first version looked generic. This pass gives Techsoul a recognisable identity ("a universe of problems") while keeping the v1 §21 palette: white, near-black and gray with one green accent.

**Design system v2** (`src/app/globals.css`, appended block):
- **Tokens:** ink and space colours, an accent glow, expo, quint and spring easings, lift and glow shadows.
- **Backgrounds:** a drifting green aurora over a masked blueprint dot grid behind every shell (`.app-backdrop`), glass headers and sidebars, and grain.
- **Motion vocabulary:** fade-up, scroll reveal (`<Reveal>`, staggered), cursor spotlight with lift (`<Spotlight>`), button sheen, shimmer skeletons, rotating words, count-up numbers, orbit and float.
- **Route transitions** with React `<ViewTransition>`:
  - pages blur-fade in and out;
  - the sidebar's active pill and the tab underline glide between items;
  - tab panels crossfade and stay mounted, so forms keep their state;
  - a problem card's title morphs into the problem page heading.
- **Reduced motion:** everything respects `prefers-reduced-motion`. The Space flight then navigates immediately.

**Problem codenames** (`src/lib/codename.ts`):
- Every problem gets a deterministic star name from its id, e.g. `VEGA-7Q4`: an FNV-1a hash, a star name and three Crockford base-32 characters.
- It appears on cards, the problem header, the landing marquee and in Space, and you can search for it in Space.
- It is display-only: URLs still use the id.

**Space** (`/space`, `src/components/space/`):
- **Launcher:** a floating orb at the bottom right of every shell. It is hidden in Space itself and in the editors.
- **The star map:** a full-screen canvas.
  - Every public problem is a star, coloured by status and sized by activity.
  - Stars are clustered by domain in coloured nebulae and joined by constellation lines.
  - Background stars move with parallax, and shooting stars cross the sky.
- **Controls:** drag, wheel and pinch to zoom; hover cards; search by codename, title or technology; domain chips; and an accessible list view.
- **The flight:** choosing a star plays a camera dive and hyperspace streaks, then opens the problem. The problem page plays a short arrival (`WarpArrival`), only straight after a jump.
- The data comes from `listSpaceProblems()` in `modules/discovery/space.ts`.

**Pages:**
- **Landing:**
  - an interactive constellation hero that reacts to the cursor;
  - rotating domain words;
  - a live marquee of recent problems with codenames;
  - count-up platform totals;
  - a "how it works" path that draws itself;
  - spotlight domain cards;
  - a dark Space teaser.
- **Auth:** a split layout with a starfield panel.
- **Shell:** an animated logo mark.
- **Lists:** Explore, Home and Bookmarks reveal cards with a stagger.
- **Problem header:** a gradient hero with a codename chip.

**Tests:** `e2e/space.spec.ts` covers:
- the launcher;
- the map;
- searching by codename and the list view;
- the flight landing on the problem page;
- leaving Space with Escape.

### Deviations
- Space is a dark page. This is an intentional exception to the light theme of v1 §21: it's a distinct place in the product, and the auth side panel and the landing teaser echo it.
- A card's title morphs only where that problem appears once on the page. Duplicate sections pass `morph={false}`, because view-transition names must be unique.
- **Motion budget:** an idle page must not keep animating. The first version had an always-drifting aurora and looping orbits on every page, which kept an idle page at 77–98% of a CPU core in the browser, slow enough to make the E2E suite time out.
  - The rule now: the backdrop is static; the logo's moon and the launcher orbit only on hover; the launcher pulses 3 times after load; and the decorative canvases run at about 30 fps and stop offscreen and in hidden tabs.
  - Idle pages now measure 0–1% of a core.
  - Continuous motion is reserved for places where it's the point: Space, the landing hero and the auth panel.

### Redesign, round 2: product-specific pages
Each page is built around something only Techsoul has — acceptance criteria, the solution lifecycle and problems as stars — rather than generic cards and lists.

- **Landing:**
  - "Watch a problem get solved" replaces the five static steps. It's a scroll-driven story (`components/landing/solve-story.tsx`) in which one example problem, pinned beside the text, plays out its lifecycle:
    - its criteria appear;
    - solvers join and ask a question;
    - a solution package assembles;
    - each criterion is ticked off with its evidence;
    - an ACCEPTED stamp lands.
  - The stage is computed from the scroll position, so it is right after a reload. On phones the example pins to the bottom of the screen.
  - "Why Techsoul" (`why-grid.tsx`) has five tiles, each stating one real guarantee: criteria first, evidence-based review, uploaded code never runs, a portfolio of accepted work, and Space. Each tile has a micro-interaction that plays on hover only.
- **Explore:**
  - A dark "Mission of the day" briefing leads the page: the open problem that has waited longest for a first solution, with its codename, what "solved" means, difficulty, effort and waiting time. The two runners-up sit beside it.
  - Results use a two-column grid on wide screens.
- **Problem card ("dossier"):**
  - a status rail;
  - a facts strip: acceptance-criteria count (as checkboxes), a difficulty gauge, effort, and days unsolved or help needed;
  - a 5-bar activity signal;
  - the whole card is clickable.
  - The card query now also selects `_count.criteria`.
- **Home ("Mission control"):**
  - a greeting in the visitor's own time zone;
  - a one-line briefing written from real counts;
  - instrument tiles that turn dark and lit only when something needs action;
  - ongoing work drawn as lifecycle tracks.
- **My Solutions:** a pipeline. Groups are labelled by whose move it is, and each solution shows its lifecycle track and version pips.
- **`LifecycleTrack`** (`components/solutions/lifecycle-track.tsx`) shows the stages Joined → Drafting → Submitted → In review → Decision. Loops and outcomes are marked: changes requested, accepted, rejected, not selected and withdrawn. Every state is shown on `/styleguide` (dev only).

### Redesign, round 3: the night public site

The public site (landing, How it works, terms, privacy) and the auth group (login, signup, onboarding) now use a black "night" theme. Its design language: big tight display type, mono bracket labels such as `• [HOW IT WORKS]`, hairline rules framing the viewport, numbered rows, a right-aligned spec sheet and line-art domain cards. The accent stays Techsoul green, which glows as #7FBF8C on black.

- **Theme:** `.theme-night` in `globals.css` re-maps the color tokens for a subtree. UI components use the new `--color-panel` token instead of a literal white, so they work in both themes.
- **Building blocks:** these live in `src/components/night/`:
  - `Eyebrow`: the scramble-decode label;
  - `SplitHeading`: words rise on view;
  - `BracketLink`;
  - `LineArt`: per-domain drawings, stroke-drawn on view;
  - `SideTab`;
  - `SmoothScroll`: Lenis, off under reduced motion.

  There is also `src/components/motion/in-view.tsx`.
- **Landing:** sections in order:
  1. a full-screen hero under a glass header;
  2. the mission statement;
  3. a live marquee and spec sheet;
  4. the `[01]–[04]` why-rows;
  5. the scroll story;
  6. the line-art domain grid;
  7. the Space call to action.

  `why-grid.tsx` was removed.
- **Signed-in app:** also night now, applied with `theme-night` on `<html>` so dialogs and menus inherit it. Hardcoded white and ink classes were swapped for `bg-panel` and `text-background`.
- **Deviation:** the public site departs from the v1 §21 light palette, at the owner's request.
- **Verified:** lint, typecheck and 318/318 unit tests pass. E2E: 15 of 16 pass; the failure is the known community "Top contributors" assertion caused by data accumulated from earlier runs.
- **In-page sections (night):**
  - Corners are square everywhere; radius tokens are zeroed under `.theme-night`, and circles are kept.
  - `PageHeader` has an optional `eyebrow`, a large tight title and a hairline rule.
  - `SectionTitle` renders as `• [SECTION]`; the brackets are aria-hidden, so heading names are unchanged.
  - New `NightSection`: rule, bracket title and mono action.
  - Home instruments are numbered `[01]–[04]`.
  - Problem detail boxes use mono captions.
- **Back to white (owner's request):** the product uses the light palette again. The night structure stays everywhere: bracket labels, hairline rules, square corners (radius tokens zeroed on `:root`), numbered rows and line art. `.theme-night` now marks only two deliberate dark bands: the landing page's Space section and the starfield panel beside the auth forms.

### Presentation readiness: audience questions and design gaps

- **New public pages:**
  - `/faq`: 16 answers in 5 groups, grounded in Blueprint C1–C3, C8 and E.6–E.9, with numbered `<details>` rows.
  - `/for-teams`: what works today, what is planned (each item labeled "Planned"), and what is and isn't a good fit.
  - `/contact`: a working form. Validation is in `src/modules/contact/schemas.ts` (unit-tested). It is rate limited (5 per hour per IP) and has a honeypot field. Messages reach every admin as a notification and an email, so no new table was needed. `?topic=teams` preselects the topic.
- **Landing page:**
  - a "Why not just ask AI, a forum, or hire someone?" comparison table; it compares categories, not named companies;
  - a four-question FAQ preview.
- **Restyled into the new design language:** About, Terms, Privacy, the 404 page (it keeps the "Page not found" text that the tests look for) and the route error page.
- **Link preview:** `src/app/opengraph-image.tsx` generates a 1200×630 image.
- **Navigation:**
  - the header adds For teams and FAQ;
  - phones get a menu with every link;
  - the footer adds a Company column;
  - the sitemap lists the public pages;
  - reserved usernames now include the new routes.
- **New users:** "Picked for your skills" on Home is now a three-step setup card linking to the profile editor.
- **Contrast:** `--color-muted` is now #5f5f5f and `--color-subtle` is now #737373, so small labels pass WCAG AA on white. The old subtle grey was about 2.5:1.
- **Tests:** a new `e2e/public-pages.spec.ts` covers the landing comparison, FAQ, For teams → Contact with the topic preselected, the contact form's validation and success, and the link-preview image.

## TechSoul 2.0 — Stage 1: stabilise the foundation

The owner approved a new direction (proof-of-skill: verified engineering work), starting with Software Engineering and AI/ML. Stage 1 fixes the integrity problems found in an external code review.

- **Acceptance:** accepting with any criterion not fully met now needs an explicit tick and a written reason of 30+ characters. Appeal reversals follow the same rule. Two simultaneous acceptances cannot both win.
- **Submissions:** every change to a draft goes through `withEditableVersion` (`modules/solutions/service.ts`), which locks the solution row, so a submitted version can't change.
- **Moderation:** removed solutions no longer appear in portfolios, counts, the accepted banner or the comparison, and can't be reviewed or published.
- **Visibility:** `modules/problems/access.ts` (`canViewProblem`) is used by problem pages, downloads and published solutions; private problems are also left out of search suggestions, bookmarks and portfolios.
- **Criteria:** scores are matched by criterion text, not position (comparison, revision editor, "what changed").
- **Uploads:** a production build without `CLAMAV_HOST` refuses uploads unless `ALLOW_UNSCANNED_UPLOADS=true` (local testing only).
- **Starter problems** no longer claim a resource they don't have.
- **Checks:** `npm run test:integration` and a GitHub Actions workflow (`.github/workflows/ci.yml`).

Still open (not part of stage 1): reputation points already awarded are not reversed when a solution is removed; resource changes are not in requirement snapshots; notifications have no retry; scheduled jobs are unbounded.

## TechSoul 2.0 — Stage 2: core workflow

- **Criteria** keep their id when edited (`modules/problems/criteria.ts`) and are **required or optional**. Only unmet required criteria need the acceptance override. Comparison marks scores given against earlier wording.
- **Evidence** can be tied to specific criteria; the reviewer sees what was offered for each.
- **Contributions** (`modules/contributions`, "Investigation" tab): public root causes, reproductions, partial fixes, tests and findings. The creator marks one useful: +15 reputation, at most 5 rewarded per creator–author pair. They can be reported, removed and exported.
- **Quick problems** (`/problems/new/quick`): one form, explanation-level help only, lighter checklist. Asking for more brings back the full checklist. Security problems must use the full form.
- **Review promise:** the creator can commit to 2, 7 or 14 days; shown on the problem and its card, with a "Review is late" warning.
- **Migration:** `20261218154826_contributions_evidence_commitment` only adds columns and one table. Run `npm run db:migrate` on existing databases.

Not done in stage 2: Explore filters for materials/review promise (stage 4), contributions on profiles (stage 3), reminders when a promised review is late.

## TechSoul 2.0 — Stage 3: GitHub and verified skill

- **GitHub sign-in** (`modules/auth/github.ts`), shown only when an OAuth app is configured. An existing account is linked by email only if that email was already verified here. New people confirm age and terms; their account has no password until they set one by email. No access token is stored.
- **Issue import:** the quick problem form can be pre-filled from a public GitHub issue.
- **Pull request and commit links** record the commit they pointed at, GitHub's check results, and a warning when the change edits tests or CI. These are pointers for a reviewer and never raise the verification level.
- **Verification levels** (`modules/verification`), per submitted version: 0 Submitted, 1 Evidence attached, 2 Creator reviewed, 3 Reproduced (someone other than the solver), 4 Verified (creator or moderator tested a named commit). Failed checks are shown too. Checks can be reported and removed.
- **Demonstrated skills** on profiles: counts of accepted solutions and useful contributions per domain and technology, with the highest level reached. Public problems only.
- **Migration:** `20261219090000_github_verification`.

Limits to know about: a level records what a person reported doing; Techsoul does not run any code. Nothing prevents two cooperating accounts from vouching for each other (anti-fraud work is still open). Not done: private repositories, automatic test runs, notifying the solver of a new check.

## TechSoul 2.0 — Stage 4: home, explore and problem pages

Same white, hairline, square style; the structure changed.

- **Landing:** two paths (solve a problem, get help), then real unsolved problems, the five verification levels, the worked example, the comparison, domains, questions and Space. The mission statement, live counters, ticker and large domain artwork are gone.
- **Cards:** technologies, effort, difficulty, criteria count and help level in one line; materials, review promise and creator record underneath. The difficulty bars and activity signal are gone.
- **Explore:** one-click filters for materials attached, review time promised, matches my skills and unsolved first. The separate "Needs a first solution" spotlight is gone.
- **Problem page:** title on top; facts, "Solve this problem", participation and creator in a side column that stays in view.
- **Home:** what needs you, your work, matched problems, unsolved problems. "Recently active" is gone.

## TechSoul 2.0 — Stage 5: practice challenges

- **15 challenges** in `challenges/`: eight JavaScript (software engineering), seven Python (AI/ML). Each is a small program with a real bug and a test file that fails until it is fixed. No installation needed.
- **Publishing:** `npm run db:seed:challenges -- --owner <verified email>`. Each becomes an ordinary problem with its code, tests and README attached as a zip. That account reviews the answers. Running it again changes nothing that already exists, so later edits to a challenge do not reach one already published.
- **Checks:** `npm run challenges:verify` (also in CI) proves every starter fails. With reference solutions present it also proves each can be solved.
- **Reference solutions** stay in `challenges/.solutions/`, which git ignores so that answers are not public. They exist only on the machine that has them: back them up.

Limits to know about: Techsoul does not run the submitted code; the reviewer does. The tests are visible to solvers, so reviewers should check that the test file is unchanged.
