# Techsoul — Master Blueprint (v2)

**A universal technical problem-solving platform**

| | |
|---|---|
| Document type | Product blueprint, research basis and implementation specification |
| Version | 2.0, the research-backed revision of the original PRD (v1) |
| Date | 10 December 2026 |
| Status | Waiting for approval before implementation |
| Source of truth | This document. Part E is binding for implementation. Appendix A (the original PRD) still applies wherever this document doesn't override it. |

---

## How to read this document

| Part | What it contains | Who it's for |
|---|---|---|
| **A. Origin and thinking** | How Techsoul was conceived and refined | Anyone asking "how did you come up with this?" |
| **B. Market research** | How 15+ similar platforms work, what Techsoul takes from them and what it avoids | Investors, mentors, reviewers |
| **C. Risks and decisions** | 16 real-world risks found in v1, each with a decision | Everyone |
| **D. The Techsoul workflow** | The complete step-by-step flow: posting, discovering, solving, reviewing, resolving | Everyone; the heart of the product |
| **E. Implementation specification** | State machines, rules, data model changes, limits, roadmap | Developers |
| **F. Open questions** | Decisions still needed from the founder | Founder |
| **Appendix A** | The original PRD (v1), kept exactly as written | Reference |

Where Part E and Appendix A disagree, **Part E wins**. Every override is listed in Part E.12.

---

# PART A — Origin and Thinking

## A.1 The starting idea

Technical problems rarely fit in a text box. A broken object detector needs the dataset, the model and the metrics. A failing ESP32 sensor needs wiring photos and serial logs. A deployment failure needs the Dockerfile and CI logs. The existing platforms each handle only one slice:

- **Q&A sites** (Stack Overflow) handle short text answers.
- **Code hosts** (GitHub) handle code, but not problem descriptions or competing solutions from strangers.
- **Competition sites** (Kaggle, Topcoder) handle structured contests, but only for organizations running formal challenges.
- **Freelance marketplaces** (Upwork, Codementor) handle paid, one-to-one work.

Techsoul's core idea: **every problem becomes a workspace, and every solution becomes a structured, reviewable package.** The package can hold code, models, designs, configs, evidence and an explanation. Several people can attempt the same problem independently, and the person who posted it decides which attempt meets the requirements.

## A.2 How the idea was refined

1. **v1 PRD:** The founder defined the product: universal workspace, multi-artifact solutions, versioning, creator-controlled review, a minimal design system and a phased roadmap.
2. **Critical review:** A review of v1 found that its biggest risks were about people and incentives, not technology. Why would anyone solve? Who owns the work? How do you avoid an empty platform? What happens when creators vanish?
3. **Market research:** We studied how established platforms solved these same problems, including the ones that failed and why (Part B).
4. **v2 blueprint (this document):** Every risk now has a concrete decision, the complete user workflow is specified, and the build plan is updated.

## A.3 The one-sentence positioning

> **Techsoul is where hard, real-world technical problems — the ones that need real data, real hardware, real environments and real judgment — get solved by people who prove their skill through accepted, evidence-backed solutions.**

This positioning is deliberate. The research (Part B.1) shows that AI assistants now answer most simple "how do I fix this error" questions. That traffic left Stack Overflow, while **difficult and data-scarce problems held up far better**. Techsoul is built for that second group of problems.

---

# PART B — Market Research: What Exists, What We Take, What We Avoid

## B.1 Stack Overflow — the Q&A benchmark

**How it works:** Questions and answers, community voting, one "accepted answer" chosen by the asker, reputation points that unlock privileges, and optional bounties paid in reputation. In 2024 it launched **Staging Ground**, a private space where reviewers give new askers feedback before a question goes public. Reviewers mark questions as ready, needing changes, off-topic or duplicate, and don't downvote. In 2025 it added an AI **Question Assistant** that suggests improvements to drafts, because reviewers kept writing the same comments.

**What happened:** Monthly questions fell from roughly 110,000 before ChatGPT to the low thousands by late 2025. Commentators blame AI, but also harsh moderation and hostility to newcomers. A study of more than 2 million questions found that **easy questions declined sharply while difficult questions became relatively more common, and declines were smaller in data-scarce domains.**

**We take:**
- The accepted-solution concept.
- Reputation that rewards contribution.
- A **Staging Ground–style pre-publication quality check**, so problems are clear before solvers see them.
- An automated draft checklist, like Question Assistant.

**We avoid:**
- Harsh, punitive moderation of newcomers.
- Treating every question as text-only.
- Competing for easy questions that AI already answers.

## B.2 GitHub Discussions — lightweight structured Q&A

**How it works:** Discussions are organized into categories. A Q&A category lets the author mark one comment, or a nested reply, as the answer, which is then highlighted. Maintainers can define **category forms**, which are templates for new discussions.

**We take:**
- **Problem-type templates**, the equivalent of category forms. This confirms the v1 idea of domain-specific fields.
- Highlighting the accepted outcome at the top.
- Letting creators pin clarifications from discussion replies.

## B.3 Kaggle — competitions, notebooks and progression

**How it works:** Kaggle has five progression tiers: Novice, Contributor, Expert, Master and Grandmaster. Users advance through medals earned in competitions and through upvoted notebooks, datasets and discussions. Discussion medals need only 1, 5 or 10 upvotes, so even helpful comments count toward progress. **Competition winners usually must license their solution under an OSI-approved open-source license (often MIT) and publish a methodology write-up.**

**We take:**
- **Tiered reputation with visible progression.** It gives solvers a reason to contribute before money exists.
- Credit for helpful discussion, not only for winning.
- **A clear license that applies when a solution is accepted.**
- **A mandatory explanation** with every solution.

## B.4 Topcoder — crowdsourced challenge lifecycle

**How it works:** Challenges move through fixed phases: Submission, then Screening, then Review against a **scorecard**, then an **Appeals** window (time-limited, roughly 24 hours), then Appeal response, then Results. **Reviewers score each submission against the requirements, not against other submissions,** and must justify every score. Topcoder tracks a **reliability rating**: the share of a member's last 15 registered projects where they submitted on time and passed review. Some contests pay both first and second place.

**We take:**
- **An acceptance-criteria scorecard.** The creator defines criteria up front, and every solution is checked against those criteria, not against other entries.
- **A one-time appeal** when a solution is rejected.
- **A reliability metric** for solvers ("started work, then delivered").
- **Recognition beyond the winner** (honorable mention).

**We adapt:** Topcoder's 24-hour appeal window suits professional contests. Techsoul uses longer, friendlier windows.

## B.5 Algora, Opire and Gitcoin — bounties on GitHub issues

**How it works:**
- **Algora:** A solver comments `/attempt #issue` to declare they're working on it, so others can avoid duplicate work. They then link a pull request with `/claim`, and the maintainer approves and pays.
- **Gitcoin:** Offered "permissionless" bounties (anyone can start) and "approval required" bounties (the funder screens applicants first). Its documented problem was **abandoned work**: people start enthusiastically, never finish, and block others. Moderators removed and blocked serial claimers.

**We take:**
- **"Start Working" as a visible, non-exclusive attempt declaration** with an optional estimated delivery date.
- **Automatic inactivity handling** for attempts with no activity.
- An "approval required" mode, kept as a future option.

## B.6 Bountysource — the failure case

**What happened:** An open-source bounty platform was acquired in 2017. In 2020 it tried to change its terms retroactively so that unclaimed bounties older than two years would be kept by the platform, with two weeks' notice. It withdrew the change after backlash, but trust was lost. Its parent company filed for bankruptcy in 2023, and payouts to developers were reportedly left unpaid. Other bounty products, such as Replit Bounties and OnlyDust, are also reported as discontinued. The category is fragile.

**We avoid:**
- **Never change terms retroactively** for existing problems and solutions.
- **Never hold user money ourselves.** When rewards arrive (Phase 10), use a regulated payment or escrow partner.
- **Don't build the business on bounties alone.** Reputation and portfolio value come first.

## B.7 HackerOne and Bugcrowd — security programs, quality and duplicates

**How it works:**
- Every program publishes an explicit **scope** (in-scope assets only by default) and **safe-harbor** terms.
- Programs can require a minimum **"Signal"** (a reputation-quality score) before a hacker can submit.
- **Duplicates:** the first valid report of an issue earns the reward. Later reports are linked to it as duplicates. Intigriti adds an "accepted duplicate" status that acknowledges valid but later reports.
- **The AI-slop crisis:** In 2025 the curl project required reporters to disclose AI use, as AI-generated junk reached about 20% of submissions and later spiked to 8 times normal volume. In January 2026, curl ended its bug bounty program entirely.

**We take:**
- **Cybersecurity problems must declare an explicit authorization statement and scope** before publishing.
- **Reputation gates and rate limits** for new accounts.
- **Mandatory AI-use disclosure** on every solution.
- **Timestamps that settle "who was first"** when solutions overlap.
- **An honorable-mention status**, similar to "accepted duplicate", so valid later work isn't wasted.

**Lesson:** Low-effort AI submissions can kill a platform. Quality controls are built in from v1, not added later.

## B.8 InnoCentive (Wazoku) — intellectual property in open challenges

**How it works:** Depending on the challenge, the **winning** solver either transfers or licenses their IP to the seeker. **Non-winners keep all rights** to their submissions after evaluation. Each challenge agreement spells this out before anyone submits, and includes a confidentiality period.

**We take:** The rule that **non-accepted solvers keep 100% of their rights**, and that **the license is shown before submission and applies only on acceptance**. This addresses the biggest gap in v1.

## B.9 Spec-work contests (99designs, crowdSpring) — the backlash

**What happened:** Design contests drew strong criticism from the professional community (the No!Spec movement). Many people do the work, only one gets paid, and clients can fish for free ideas. Defenders point out that contests help newcomers build portfolios and get noticed. Most participants are early-career.

**We take and avoid:**
- Techsoul states openly that **the main value of solving is portfolio and reputation**, and designs for that.
- **Creators are accountable** through a public track record.
- **Requests for very large amounts of work are limited** for new or low-trust creators.
- **Solutions are sealed** (private to the creator) so ideas can't be fished from the crowd.

## B.10 Upwork and Codementor — paid help models (for the future)

**How it works:**
- **Upwork:** Funds sit in escrow per milestone before work starts. Disputes have hard response deadlines: a client who doesn't respond within 5 days loses the dispute by default. Mediation comes first, and optional arbitration after that.
- **Codementor:** Separates **live sessions** (a quick question answered 1:1) from **freelance jobs** (scoped work, payment held until done).

**We take:**
- **Response deadlines with default outcomes** (creator review timeouts in D.9).
- The **mediation-first dispute model**, applied without money in v1.
- Confirmation of v1's three **help levels** (Explanation, Technical Solution, Complete Implementation), which map onto Codementor's session-vs-job split.

**We defer:** Escrow, milestones and payments go to Phase 10, through a regulated partner.

## B.11 Devpost and hackathons — structured submissions

**How it works:** Submissions usually require a written description, a **repository link** and a **short demo video (about 2–3 minutes)**. Judges score against a published rubric, often on a 1–5 scale, and may not watch long videos.

**We take:**
- A **solution template** with summary, approach, repository or link, an **optional demo video under 3 minutes**, and run instructions.
- **Published acceptance criteria** visible to all solvers before they start.

## B.12 Hackster.io — the hardware community

**How it works:** A large community for electronics and embedded projects. Projects typically present hardware components, schematics and PCB files, code, and a written story.

**We take:** The **IoT/Hardware solution template**: components list, wiring or schematic, firmware, test evidence (photos, video, serial logs) and a written explanation.

## B.13 Legal context — India's DPDP Act 2023 and the 2025 Rules

India's Digital Personal Data Protection Act and its Rules (notified November 2025):

- Define a **child as anyone under 18**.
- Require **verifiable parental consent** for children. A simple "I am over 18" tick box isn't sufficient.
- Prohibit behavioral tracking of children.
- Require erasure of personal data after long inactivity on large platforms.

**Decision:** Techsoul v1 is **18+ only** and minimizes personal data. Supporting minors (for example, school students) is a future feature that needs a verifiable parental-consent flow. Legal counsel should confirm this before launch.

## B.14 Research summary

| Platform | Main lesson for Techsoul |
|---|---|
| Stack Overflow | Pre-publication quality review; be kind to newcomers; AI took the easy questions, so focus on hard ones |
| GitHub Discussions | Templates per problem type; highlight the accepted outcome |
| Kaggle | Tiered reputation; credit helpful discussion; license applies on win; write-up required |
| Topcoder | Criteria scorecard; judge against requirements, not other entries; appeals; reliability rating |
| Algora, Gitcoin | Visible "attempt" declarations; handle abandoned work |
| Bountysource | Never change terms retroactively; never hold funds yourself; don't rely on bounties alone |
| HackerOne, Bugcrowd, curl | Scope and authorization for security problems; reputation gates; AI-use disclosure; first-valid timestamps |
| InnoCentive | Non-winners keep their rights; license shown before submission |
| Spec-work backlash | Creator accountability; sealed solutions; be honest about the value of solving |
| Upwork, Codementor | Response deadlines with default outcomes; mediation first; payments only via partners later |
| Devpost | Structured submission with repo, short demo and published rubric |
| Hackster | Hardware solution template |
| DPDP Act | 18+ only in v1; minimal data; deletion rights |

**What none of them do, and Techsoul does:** One universal workspace across *all* technical domains, where *anyone* can post a real problem (not only organizations running formal contests), and solutions are *multi-artifact, versioned, evidence-backed packages*, reviewed against explicit criteria.

---

# PART C — Risks Found in v1 and the Decisions Taken

Each risk lists the problem, the evidence for it and the decision. Decision IDs (C1–C16) are referenced in Part E.

### C1. No incentive for solvers
- **Problem:** v1 asks for days of work (models, firmware, full implementations) but defers all rewards to Phase 10.
- **Evidence:** Kaggle's tiers and Stack Overflow's reputation show that non-monetary progression works. Spec-work research shows portfolio value is the main motivator for early-career contributors.
- **Decision:** Build **Reputation, Tiers, Badges and a Proof-of-Skill Portfolio** into v1 (E.7). The profile's "Accepted Solutions" section becomes a verifiable portfolio. The Reward placeholder from v1 remains a placeholder.

### C2. Free labor and unpaid spec work
- **Problem:** Many people work, one is accepted, and the rest feel exploited. Companies may post real paid work to get free implementations.
- **Decision:**
  1. A public **Creator Track Record** on every problem and profile: acceptance rate, median time to first review, and problems closed without an accepted solution.
  2. A new **Honorable Mention** status that awards reputation to valuable non-accepted solutions.
  3. When a problem is resolved, other solutions become **"Not Selected"**, not "Rejected".
  4. **"Complete Implementation"** requests require creator trust level ≥ 2 (E.8).
  5. A required **estimated effort** field on every problem.

### C3. Ownership and licensing undefined
- **Problem:** Who owns a submitted solution? Can the creator use a rejected one? Companies won't post proprietary material.
- **Evidence:** InnoCentive (non-winners keep their rights) and Kaggle (license applies on win).
- **Decision:** See **E.6, Licensing and Visibility**. In short:
  - Solutions are **sealed**: only the creator and solver see them.
  - The solver **keeps all rights unless the solution is accepted**.
  - On acceptance, the creator receives the **license the solver chose at submission** (default: MIT for code, CC BY 4.0 for documents and media).
  - The creator may use a non-accepted solution only for evaluation.
  - Terms are shown before submission and are **never changed retroactively**.

### C4. Too broad at launch (cold start)
- **Problem:** Twelve domains with little content make the platform feel empty.
- **Decision:** The architecture stays universal, as v1 intended. **Launch focus is Software Engineering and AI/ML**, which get featured placement, polished templates and seeded content (50–100 real problems before public launch). Other domains are live but labeled **"Early access"**. Domains are configurable data, so this is a configuration setting, not code.

### C5. AI assistants already answer easy problems
- **Problem:** If Techsoul fills with easy questions, it competes with free, instant AI and loses. AI-generated junk solutions can also drown reviewers, as happened to curl.
- **Decision:**
  1. Position Techsoul for **hard, context-heavy problems** (A.3).
  2. Before publishing, ask the creator **"What have you already tried?"**, including AI tools. This field is required.
  3. Require an **AI-use disclosure** on every solution: None, Assisted, or Substantially generated. Undisclosed generated content can be reported.
  4. **"Technical Solution" and "Complete Implementation" solutions require at least one evidence item** (test output, metrics, screenshot or video), or a written reason why evidence isn't possible.
  5. Rate limits and trust levels for new accounts (E.8).

### C6. Creators who disappear
- **Problem:** Solutions wait forever, and solvers lose trust.
- **Decision:** A **review timeout ladder** (D.9): reminders at day 3 and day 7; a public **"Awaiting creator response"** badge at day 14; an automatic **"Stale"** status at day 30. All of it counts in the Creator Track Record. Solvers can withdraw a solution at any time.

### C7. Storage cost and file risk
- **Problem:** Model weights and datasets are huge, and every upload is a potential malware vector.
- **Decision:**
  - Per-file limit **25 MB**. Per-solution limit **100 MB**. Per-problem resource limit **100 MB**.
  - **Large artifacts go to links** (GitHub, Hugging Face, Google Drive, Kaggle).
  - Files are checked against an **allowlist of types and magic bytes**, and executables are blocked.
  - Files live in **private storage behind short-lived signed URLs**.
  - A malware-scan hook exists, with the scanner added in Phase 8.
  - Full rules in E.9.

### C8. No business model
- **Decision (hypothesis, nothing built in v1):** The core stays free. Future revenue options, in order of fit:
  1. **Private and priority problems** for companies.
  2. **Talent discovery**: companies browse proven, accepted-solution portfolios.
  3. **A platform fee on rewards**, once rewards exist via a payment partner.

  The data model leaves room for these (problem visibility field, organization support later).

### C9. Plan too large before validation
- **Decision:** Define a **Launch MVP**: Phases 0–7 plus the essential parts of Phase 8. Put it in front of real users before building integrations or advanced features. See E.11.

### C10. Duplicate and low-quality problems
- **Evidence:** Stack Overflow's Staging Ground and Question Assistant.
- **Decision:**
  - The creation flow includes an automatic **quality checklist** (minimum lengths, required sections, expected outcome, acceptance criteria) and a **similar-problem check** on the title before publishing.
  - **A user's first problem goes to a moderation queue** (status `PENDING_REVIEW`) before going public. After one approved problem, later problems publish directly.
  - Moderators can send a problem back with **"Needs clarification"** feedback, written in a kind and constructive template.

### C11. Disputes
- **Decision:**
  - Rejection **requires written feedback** (minimum 30 characters) and at least one unmet acceptance criterion.
  - The solver may **appeal once**, within 7 days, with a reason. The creator has 7 days to respond: uphold, or reverse to Changes Requested or Accepted.
  - Unresolved appeals are visible to admins and recorded. They aren't binding while there's no money involved, but they count toward the Creator Track Record if the creator doesn't respond.

### C12. Legal basics
- **Decision:** Before public launch, publish:
  - Terms of Service
  - Privacy Policy
  - Content and Solution License Terms
  - Acceptable Use Policy (including security-research rules)
  - A copyright takedown and contact process

  Other requirements:
  - **Minimum age 18.**
  - **Account deletion** (soft-delete, then hard-delete after 30 days, with contributions anonymized rather than removed to keep workspaces intact).
  - **Personal data export.**
  - Legal text drafted in-house must be reviewed by a lawyer.

### C13. Trust and identity
- **Decision:**
  - **Email verification is required** before posting, submitting or commenting.
  - Password security: Argon2id hashing and login rate limiting.
  - "Sign in with GitHub or Google" is optional and comes later.
  - **Trust levels 0–3** (E.8) control limits.

### C14. Onboarding
- **Decision:** After signup, a 3-step onboarding:
  1. Pick domains, skills and interests.
  2. A 30-second "How Techsoul works" explainer: Post, then Work, then Submit, then Review, then Resolve.
  3. Show 3–5 suggested problems and a "Post your first problem" call to action.

  Empty states on every page explain what to do next.

### C15. Measuring success
- **Decision:** Track these from day one, shown in the admin dashboard:

  | Metric | Why it matters |
  |---|---|
  | Time to first participant | Is discovery working? |
  | Time to first solution | Are solvers motivated? |
  | % of problems with ≥1 solution in 14 days | Supply health |
  | Acceptance rate | Are solutions good, and are creators engaged? |
  | Median time to first review | Creator responsiveness |
  | % of problems resolved within 30 days | Overall product success (**North Star**) |
  | Weekly active solvers | Community health |
  | Appeals per 100 reviews | Fairness signal |

### C16. Search engines and public visibility
- **Decision:**
  - Public problems are indexable by search engines.
  - Resolved problems show the accepted solution's **summary**. The full content appears only if the solver chose to publish it (E.6).
  - Private resources, sealed solutions and drafts are never indexable or reachable by guessed URLs (`noindex`, authorization on every request).

---

# PART D — The Techsoul Workflow (the core of the product)

This is the complete experience, step by step. Each step names the screen, what the user does, what the system does, and which rules apply.

## D.1 The big picture

```
 CREATOR                      PLATFORM                         SOLVERS
 ───────                      ────────                         ───────
 Post a Problem ───────────▶  Quality check ─▶ (first post:
   (type → domain →           moderation queue) ─▶ PUBLISHED
    template → criteria)               │
                                       ▼
                              Problem Workspace  ◀──────────  Explore / Search / Recommended
                              (Overview · Solutions ·              │
                               Discussion · Resources ·            ▼
                               Activity)                     "I'm Interested" (watch)
                                       │                     "Start Working" (declare attempt)
 Answers questions ◀───────── Discussion / Clarifications ◀── Asks questions
 (pins clarifications)                 │                           │
                                       │                           ▼
                                       │                     Works externally (IDE, Colab,
                                       │                     Figma, Arduino IDE…)
                                       │                           │
                                       ▼                           ▼
 Notified ◀──────────────────  Solution SUBMITTED (sealed) ◀── Solution package: explanation,
                                       │                      artifacts, evidence, run steps,
                                       ▼                      AI disclosure, license
 Review against criteria ─▶  Accept / Request changes /
 (scorecard)                  Reject (+appeal) / Honorable mention
                                       │
                         ┌─────────────┴──────────────┐
                         ▼                            ▼
               Changes requested ─▶ v2, v3…     ACCEPTED ─▶ Problem RESOLVED
                                                      │      Others ─▶ NOT SELECTED
                                                      ▼      (+ honorable mentions)
                                             Reputation awarded · License granted ·
                                             Solver may publish solution · Portfolio updated
```

## D.2 Flow 1 — A creator posts a problem

**Screen: Post a Problem (a 5-step wizard with a progress bar and autosaved draft).**

**Step 1 — What kind of problem?**
- The creator picks a **Problem Type** from 12 cards (Bug/Error, Development/Feature, Optimization, Architecture, AI/ML, Data/DB, DevOps, Cybersecurity, Networking, IoT/Hardware, UI/UX, Technical Research). Each card has a one-line description.
- They pick a **Primary Domain**, pre-suggested from the type and changeable.
- They add **Technology tags** with autocomplete from the Technology table. New tags can be suggested and are moderated.

**Step 2 — Describe the problem** (guided sections, each with helper text and an example):

| Section | Required | Notes |
|---|---|---|
| Title | ✅ | 15–150 characters. A **similar-problems panel** appears as you type. |
| Short summary | ✅ | 30–280 characters, shown on cards |
| What is the problem? | ✅ | Markdown editor, ≥ 100 characters |
| Current behavior vs. expected behavior | ✅ | Two fields |
| What have you already tried? (including AI tools) | ✅ | Required (C5) |
| Constraints | optional | Versions, hardware, budget, licensing limits |
| Difficulty (creator's estimate) | optional | Beginner, Intermediate, Advanced, Expert |
| **Estimated effort** | ✅ | < 2 hours, half a day, 1–3 days, 1 week+ (C2) |

**Step 3 — Domain-specific details:** These fields come from the selected type or domain's **template** (stored in the database as a JSON schema; see E.5). Examples: AI/ML shows model, dataset, framework and versions, current metrics, target metrics and hardware. IoT shows board, sensors, wiring and firmware environment. **Cybersecurity additionally requires an Authorization and Scope statement** (who owns the target, what's in scope, and confirmation that testing is authorized). Without it, the problem can't publish.

**Step 4 — Outcome, criteria and resources:**
- **Expected outcome:** free text, required.
- **Acceptance criteria:** a checklist of 1–10 items, at least 1 required. Example: "mAP@0.5 ≥ 0.80 on the provided validation set", or "API p95 latency < 200 ms under the included load test". **These criteria form the review scorecard** (Topcoder-inspired).
- **Help level:** Explanation, Technical Solution, or Complete Implementation (needs trust level ≥ 2).
- **Resources:** upload files (within limits) and add links. Each item gets a label and a kind (log, dataset, repo, diagram, and so on).
- A **secret warning:** before publishing, the description and text resources are scanned for things that look like API keys, tokens or passwords, and the creator is warned.
- **Optional deadline:** "Accepting solutions until …". With no deadline, the problem stays open until resolved, closed or stale.

**Step 5 — Preview and publish:**
- A full preview exactly as solvers will see it.
- An **automatic quality checklist**: green ticks or yellow suggestions (for example, "Add at least one log or screenshot", or "Your acceptance criteria aren't measurable").
- The creator confirms the content guidelines and license terms.
- **Publish:**
  - **First problem ever:** status `PENDING_REVIEW`. The creator sees: "A moderator will check it shortly; you'll be notified." A moderator approves it, or returns it with constructive "Needs clarification" feedback.
  - **Later problems:** status `OPEN` immediately.
- What the system does on publish:
  - Creates the workspace.
  - Writes a `PROBLEM_CREATED` activity record.
  - Indexes the problem for search.
  - Notifies users whose interests match (batched).

## D.3 Flow 2 — How solvers discover problems

**Screens: Home, Explore, Bookmarks, Notifications.**

- **Home:** "Matching your skills", "Recently active", "Needs a first solution" (problems with 0 solutions get a visibility boost to fight cold start), and "My ongoing work".
- **Explore:** Search, filters (domain, type, technology, difficulty, effort, help level, status, date) and sort (newest, recently active, most discussed, most solutions, recently updated, **needs solutions**).
- **The problem card shows:**
  - Title and summary
  - Domain and tags
  - Difficulty and effort
  - Status
  - Participants, solutions and comments counts
  - Age
  - **Creator track-record chip** (for example, "Accepts 80% · replies in ~2 days")
- **Bookmark** saves a problem without participating.

## D.4 Flow 3 — A solver joins and asks questions

**Screen: Problem Workspace, Overview tab.**

1. The solver reads the overview, criteria and resources. Resource files are downloadable only by signed-in, verified users.
2. **"I'm Interested":** follows the problem and receives updates. Doesn't count as working.
3. **"Start Working":** declares an attempt. Optional fields: estimated delivery date, and a short note on the planned approach (shown to the creator only).
   - **Non-exclusive.** Many people can work at once. The participant list shows "N people working".
   - Activity record: `PARTICIPANT_STARTED`.
   - **Inactivity rule:** an attempt with no activity (no comment, draft save or submission) for 14 days triggers a reminder. After 21 days it's marked inactive (hidden from the "working" count, never deleted). Solvers can leave at any time.
4. **Discussion tab:** the solver asks clarifying questions. The creator answers, and can **"Pin as clarification"**. Pinned clarifications appear on the Overview under "Clarifications" and **become part of the requirements**.
5. **If requirements change** (the creator edits the description or criteria, or pins a clarification):
   - A version of the problem is saved (ProblemRevision).
   - Everyone working on it is notified, with a "what changed" summary.
   - **If solutions were already submitted**, the edit is labeled "Requirements updated after submissions", and those solutions are reviewed against the requirement version they were submitted under (E.3).

## D.5 Flow 4 — A solver builds and submits a solution

**Screen: Solution editor (draft autosaved, private to the solver).**

| Section | Required | Notes |
|---|---|---|
| Title | ✅ | |
| Summary | ✅ | Shown on solution cards |
| Explanation and approach | ✅ | Markdown, including decisions and limitations |
| Artifacts | depends on help level | Any mix of **upload**, **external link** (GitHub/GitLab, Colab, Figma, Hugging Face, Drive, …) and **code snippet** (pasted with language highlighting). Each artifact has a type family (Code, Project, Document, Data, AI/ML, Infrastructure, API, Design/Hardware, Media/Evidence) and a label. |
| Run / reproduction instructions | ✅ for Complete Implementation | Dependencies, install, run, test, expected output |
| Evidence | ✅ for Technical Solution and Complete Implementation (or a reason) | Test output, metrics, benchmark, screenshot, demo video link (under 3 minutes recommended) |
| Criteria self-check | ✅ | For each acceptance criterion, the solver marks Met, Partially, or Not met, with a note |
| AI-use disclosure | ✅ | None, Assisted, or Substantially generated |
| License for acceptance | ✅ | Defaults: MIT (code), CC BY 4.0 (docs and media). Alternatives offered: Apache-2.0, or "Creator-only license (non-exclusive, private use)". Shown clearly before submitting. |

**Submit:**
- The solution becomes `SUBMITTED` and is **sealed**. Only the creator and the solver can see its contents.
- Other users see a **solution card stub**: solver name, title, submitted date, status, and artifact count.
- A server timestamp proves submission order.
- System actions: create SolutionVersion v1, write a `SOLUTION_SUBMITTED` activity record, notify the creator, and set the problem status to Under Review if it isn't already.

## D.6 Flow 5 — The creator reviews

**Screens: Solutions tab, Solution detail, Compare view.**

1. The creator opens **Solutions**: a list of all submissions with status, submission date and the self-check summary.
2. **Compare view:** pick 2–3 solutions and see them side by side, with criteria matrix rows (each solution's self-check against each criterion), artifact lists and evidence.
3. Opening a solution marks it **"Under Review"** and notifies the solver: "The creator started reviewing your solution."
4. The creator fills the **scorecard**: for each acceptance criterion, Met, Partially met, or Not met, with an optional comment. Reviews are judged **against the criteria, never against other entries**.
5. **Decision:**

| Action | Requires | Result |
|---|---|---|
| **Accept** | Scorecard complete | The solution is `ACCEPTED`. The problem becomes `RESOLVED`. See D.8. |
| **Request changes** | Written feedback | `CHANGES_REQUESTED`. The solver is notified. |
| **Reject** | Feedback of 30+ characters and at least one criterion marked "Not met" | `REJECTED`. The solver may appeal once (D.10). |
| **Honorable mention** | Optional note | Can be given to any non-accepted solution at any time. Awards reputation. |

## D.7 Flow 6 — Revisions

1. The solver sees the feedback on the solution page and in a notification.
2. **"Create revision"** copies v(n) into an editable draft v(n+1). The solver edits it and writes a **change note** (required).
3. **Resubmit:**
   - Status becomes `REVISED`. The creator is notified.
   - Old versions stay read-only, along with their reviews.
4. **"What changed" view:**
   - A text diff of the explanation and instructions.
   - Artifacts added, removed or replaced.
   - Scorecard changes.

## D.8 Flow 7 — Acceptance and resolution

When the creator accepts a solution:
1. The solution becomes `ACCEPTED`, and the acceptance timestamp and acceptor are recorded.
2. The **license chosen by the solver is granted** to the creator, recorded in the Review record with the license ID and a snapshot of the license terms.
3. The problem becomes `RESOLVED`, and the accepted solution is pinned at the top of the workspace with a clear "Accepted solution" banner.
4. Every other submitted or under-review solution becomes `NOT_SELECTED`. They aren't deleted and keep any honorable mentions. Their solvers are notified kindly ("The problem was resolved with another approach…").
5. **Reputation is awarded** (E.7), and the accepted solution appears in the solver's **Portfolio**.
6. **Publish option:** the accepted solver, and any solver with a not-selected solution, can choose **"Publish my solution publicly"**. The default is private. Public solutions on resolved problems become searchable knowledge for everyone (C16).
7. Activity records: `SOLUTION_ACCEPTED`, `PROBLEM_RESOLVED`.

V1 allows one accepted solution per problem. Multiple accepted solutions are a future option.

## D.9 Flow 8 — When the creator goes quiet

| Day after a solution is submitted with no creator review | What happens |
|---|---|
| 3 | Reminder notification to the creator |
| 7 | Second reminder (and email when email notifications exist) |
| 14 | A public **"Awaiting creator response"** badge on the problem and its card. Counts in the track record. |
| 30 | The problem becomes **`STALE`**. It stays visible, solutions are kept, and solvers are notified. The creator can reactivate it with one click. |

The solver can **withdraw** a solution at any time before it's accepted.

## D.10 Flow 9 — Appeal of a rejection

1. Within 7 days of a rejection, the solver clicks **"Appeal"** and writes a reason (minimum 30 characters). Only one appeal is allowed per solution.
2. The creator has 7 days to respond: **uphold** (with a comment), or **reverse** to Changes Requested or Accepted.
3. If there's no response within 7 days, the appeal is marked "Unanswered". It's visible to admins and affects the Creator Track Record.
4. Every step is recorded in the activity timeline and solution history.

## D.11 Flow 10 — Closing without a solution

The creator can close a problem at any time with a reason: Solved elsewhere, No longer needed, Requirements changed too much, or Other.
- Pending solutions become `NOT_SELECTED`, and solvers are notified.
- The closure counts as "closed without accepted solution" in the track record, **unless no solutions were ever submitted**.

## D.12 Flow 11 — Reporting and moderation

- A **Report** button on every problem, solution, comment and profile, with a reason: Spam, Fake problem, Abuse, Malicious file, Unauthorized security challenge, Misleading, Inappropriate, Copyright, or AI-generated undisclosed.
- Admins work a report queue: review, then dismiss, hide, remove, or warn or suspend the user. **Every admin action is written to the audit log**, and removed content is kept for the record, hidden from users.

## D.13 Flow 12 — The profile as a portfolio

The profile shows:
- Basic info, skills and domains.
- **Tier and reputation**, and badges.
- **Portfolio**: accepted solutions with problem title, domain, criteria met and evidence highlights, linking to the public solution if the solver published it.
- Honorable mentions.
- Problems created, with the **Creator Track Record**.
- **Reliability** (attempts started vs. solutions delivered).
- **Reward (future feature)** placeholder, exactly as v1 specifies.

---

# PART E — Implementation Specification

## E.1 Problem status machine

```
DRAFT ──publish──▶ PENDING_REVIEW ──approve──▶ OPEN
  │                     │ return (needs clarification) ──▶ DRAFT
  └──publish (trusted)──────────────────────────────────▶ OPEN

OPEN ─(first "Start Working")─▶ IN_PROGRESS
OPEN / IN_PROGRESS ─(solution submitted)─▶ UNDER_REVIEW
UNDER_REVIEW ─(all pending solutions reviewed, none accepted)─▶ IN_PROGRESS (or OPEN if no active participants)
ANY ACTIVE ─accept─▶ RESOLVED          (terminal; creator may reopen within 7 days → UNDER_REVIEW)
ANY ACTIVE ─close─▶ CLOSED             (terminal; creator may reopen → OPEN)
UNDER_REVIEW ─30 days no review─▶ STALE ─creator reactivates─▶ UNDER_REVIEW
ANY ─admin remove─▶ REMOVED            (hidden; audited)
```
"Active" means OPEN, IN_PROGRESS, UNDER_REVIEW or STALE.

## E.2 Solution status machine

```
DRAFT ──submit──▶ SUBMITTED ──creator opens──▶ UNDER_REVIEW
UNDER_REVIEW ──request changes──▶ CHANGES_REQUESTED ──revise──▶ REVISED ──▶ (UNDER_REVIEW…)
UNDER_REVIEW / REVISED ──accept──▶ ACCEPTED
UNDER_REVIEW / REVISED ──reject──▶ REJECTED ──appeal──▶ APPEALED ──▶ REJECTED (upheld) | CHANGES_REQUESTED | ACCEPTED
SUBMITTED/UNDER_REVIEW/CHANGES_REQUESTED/REVISED ──problem resolved or closed──▶ NOT_SELECTED
any non-final ──solver withdraws──▶ WITHDRAWN
```
Every transition writes a `SolutionStatusEvent` (from, to, actor, timestamp, note). History is never overwritten.

## E.3 Requirement versioning

- `Problem` keeps its current content. Every meaningful edit (description, criteria, template fields or pinned clarification) creates a `ProblemRevision` with a snapshot and change summary.
- Each `SolutionVersion` stores the `problemRevisionId` it was submitted against.
- The review UI shows the solution's requirement version, with "Requirements changed since submission" when it differs.

## E.4 Data model changes vs. v1 §20

All v1 entities remain. Additions and changes:

| Entity | Change | Purpose |
|---|---|---|
| `Problem` | + `estimatedEffort`, `helpLevel`, `visibility` (PUBLIC; PRIVATE later), `deadlineAt`, `templateData` (JSON), `authorizationStatement` (security), `status` per E.1, `resolvedSolutionId`, `staleAt`, `lastActivityAt` | Fields from C2, C5, C6 and D.2 |
| `ProblemRevision` | **new** | Requirement history (E.3) |
| `AcceptanceCriterion` | **new**: problemId, order, text | Scorecard basis |
| `ProblemTemplate` | **new**: per type/domain, JSON field schema, version | Configurable domain fields |
| `Clarification` | **new**: links a comment to a problem as pinned requirement | D.4 |
| `WorkspaceParticipant` | + `kind` (INTERESTED/WORKING), `etaAt`, `planNote`, `lastActivityAt`, `inactiveAt`, `leftAt` | D.4 |
| `Solution` | + `aiDisclosure`, `licenseId`, `isPublished`, `honorableMention`, status per E.2 | C3, C5, D.8 |
| `SolutionVersion` | + `problemRevisionId`, `changeNote`, snapshot fields | D.7, E.3 |
| `CriterionAssessment` | **new**: versionId, criterionId, by (SOLVER self-check / CREATOR review), result (MET/PARTIAL/NOT_MET), note | Scorecard |
| `SolutionStatusEvent` | **new** | Status history |
| `Review` | + `decision`, `licenseGrantSnapshot`, `feedback` | D.6, D.8 |
| `Appeal` | **new**: solutionId, reason, response, status, deadlines | D.10 |
| `License` | **new**: catalog (MIT, Apache-2.0, CC-BY-4.0, CREATOR-ONLY) | C3 |
| `ReputationEvent` | **new**: userId, amount, reason, sourceType/sourceId | E.7, auditable |
| `Badge` / `UserBadge` | **new** | E.7 |
| `UserStats` | **new**, cached counters: reputation, tier, trustLevel, acceptedCount, reliability, creator acceptance rate, median review time | Fast profiles and cards |
| `FileObject` | **new**: shared storage record (key, size, mime, sha256, scanStatus, ownerId). Referenced by ProblemResource, SolutionArtifact, SolutionEvidence. **Ownership stays in those tables** (v1 §20.3 respected). | E.9 |
| `AuditLog` | **new** | Admin actions (v1 §17.3) |
| `Report` | + `reason` enum incl. COPYRIGHT, UNDISCLOSED_AI | D.12 |
| `Organization` | **deferred** | Future business model (C8) |

Reward entities remain **out of scope** (v1 §20.4).

## E.5 Configurable templates

- `Domain`, `Category` (problem type), `Technology` and `ProblemTemplate` are database rows managed in admin (v1 §3, "must be database-driven").
- A `ProblemTemplate.fields` value is a JSON schema of the form `[{key, label, type: text|textarea|select|multiselect|number|url|file, required, options, help}]`. The frontend renders it generically. **No domain-specific React components are needed for fields.**
- Each solution template provides suggested artifact types and evidence types per domain (B.11 and B.12). These are suggestions, never restrictions.

## E.6 Licensing and visibility rules

| Content | Who can see it |
|---|---|
| Public problem (Overview, Resources, Discussion, Activity) | Everyone (signed-out visitors see Overview and Discussion; **resource downloads require a verified account**) |
| Solution stub (solver, title, date, status, counts) | Everyone |
| Solution contents (all versions, artifacts, evidence) | **Solver and creator only** (and admins for moderation, audited) |
| Published solution (after problem resolved/closed and solver opted in) | Everyone |
| Drafts | Owner only |

- **Licensing:** The solver keeps all rights. The creator may view non-accepted solutions **for evaluation only**. On acceptance, the creator receives the license the solver selected, recorded immutably. Published solutions are additionally visible to the public under the same license.
- **Terms versioning:** Each submission stores the terms version it was made under. **Terms changes never apply retroactively** (B.6).

## E.7 Reputation, tiers and badges

| Event | Points |
|---|---|
| Solution accepted | +100 |
| Honorable mention received | +25 |
| Solution published publicly after resolution | +10 |
| Discussion reply marked as clarification by creator | +5 |
| Helpful vote on your comment (max 10/day) | +2 |
| Problem you created gets resolved (creator reward for completing the loop) | +15 |
| Your problem approved in moderation (first time) | +5 |
| Content removed by moderation | −50 |

| Tier | Reputation | Plus |
|---|---|---|
| Newcomer | 0 | — |
| Contributor | 50 | — |
| Solver | 200 | ≥ 1 accepted solution |
| Expert | 1,000 | ≥ 5 accepted, in ≥ 1 domain |
| Master | 3,000 | ≥ 15 accepted, ≥ 2 domains |

**Badges (examples):** First Solve, Domain Specialist (3 accepted solutions in one domain), Reliable (≥ 90% reliability with ≥ 5 attempts), Fast Reviewer (creator, median review < 3 days), Clear Communicator (5 pinned clarifications).

**Reliability** = solutions submitted ÷ "Start Working" attempts, over the last 15 attempts (Topcoder-inspired). It's shown only after 3 or more attempts.

All points are written as `ReputationEvent` rows, so they're auditable and recomputable.

## E.8 Trust levels and rate limits

| Level | How earned | Allowed |
|---|---|---|
| 0 | Signed up, email **not** verified | Browse, bookmark, edit profile |
| 1 | Email verified | Comment (20/day), post problems (2/day; **first goes to moderation**), submit solutions (3/day), upload ≤ 25 MB files |
| 2 | 1 approved problem **or** ≥ 50 reputation, account ≥ 7 days | Normal limits (problems 10/day, solutions 10/day), request **Complete Implementation** |
| 3 | ≥ 500 reputation, no moderation strikes | Higher limits, can flag problems as needing clarification (community moderation, later) |

Admins can override any level.

## E.9 File handling rules

- **Allowlist by extension and magic-byte check:** common source code, text, md, pdf, images (png/jpg/webp/gif/svg; svg is sanitized), video (mp4/webm), audio, csv/json/yaml/xml, ipynb, zip/tar.gz, model files (pt, onnx, h5, safetensors, pkl). Pickle-based files (`.pkl` and legacy `.pt`) carry a warning: "may execute code when loaded".
- **Blocked:** exe, msi, bat, cmd, com, scr, ps1, vbs, jar, apk, dmg, iso, and anything else not on the allowlist.
- **Limits:** 25 MB per file; 100 MB per solution version; 100 MB per problem's resources.
- **Storage:**
  - Private object storage with random keys (no user-controlled paths).
  - Downloads use signed URLs valid for 5 minutes, issued only after an authorization check.
  - `Content-Disposition: attachment` is always set.
  - Files are never served from the app domain inline.
- The scan pipeline stores `scanStatus` (PENDING, CLEAN, FLAGGED). In the MVP it uses validation plus hash checks, and a ClamAV-style scanner is added in Phase 8. Flagged files can't be downloaded.
- **Uploaded code is never executed on the platform** (v1 rule 14).

## E.10 Technology stack (proposed for Phase 0)

| Concern | Choice | Reason |
|---|---|---|
| Framework | **Next.js (App Router) + React + TypeScript** | v1 §19.3; one codebase for UI and API |
| Styling/UI | **Tailwind CSS** + our own component library (shadcn/ui-style primitives) | v1 §21 design system |
| Database | **PostgreSQL + Prisma** | v1 §19.3 |
| Validation | **Zod**, with shared schemas for client and server | Every input validated (v1 §27.2) |
| Auth | **In-house database sessions** (Lucia-style: random token in an httpOnly cookie, SHA-256 hash stored in PostgreSQL) with email and password (Argon2id), email verification and password reset; GitHub and Google OAuth later. *Changed from Auth.js in Phase 1: Auth.js cannot keep database sessions for email-and-password sign-in, and "log out of all devices" and account suspension need them.* | v1 §19.3, C13 |
| Files | **S3-compatible storage** (SeaweedFS locally — MinIO no longer publishes public images; a managed S3/R2 in production) | v1 §19.3, E.9 |
| Search | PostgreSQL full-text search (tsvector) in the MVP; a dedicated search engine later | Simple, no extra infrastructure |
| Background jobs | **Idempotent sweeps** run by a scheduler (`npm run jobs` or `POST /api/internal/jobs` with `CRON_SECRET`) for reminders, stale checks, inactivity and appeals. *Changed from pg-boss in Phase 7: same outcomes with less to operate; a queue can be added when volume needs one.* | No extra infrastructure |
| Email | A transactional email provider (dev: a local mail catcher) | Verification and reset |
| Testing | Vitest (unit), Playwright (end-to-end) | v1 §27.4 |
| Local dev | Docker Compose for Postgres, SeaweedFS (S3) and Mailpit (mail catcher) | Reproducible setup |

Architecture: a **modular monolith** (v1 §19.1). Code is organized by module (`auth`, `profiles`, `taxonomy`, `problems`, `workspace`, `solutions`, `reviews`, `reputation`, `notifications`, `files`, `moderation`, `admin`). Each module has its own service layer. UI and route handlers call services, never Prisma directly.

## E.11 Updated roadmap

The v1 phases are kept, with the additions placed where they belong:

| Phase | v1 scope | **v2 additions** |
|---|---|---|
| 0 Foundation | Stack, structure, design system, layout | Docker dev environment, module structure, component library, audit-log and activity utilities |
| 1 Auth and Profiles | Accounts, profiles, reward placeholder | Email verification, trust levels, 18+ confirmation, onboarding (C14), stats-ready profile layout |
| 2 Problem creation | Wizard, templates, resources, publish, edit | Effort, help level, **acceptance criteria**, "already tried", security authorization, secret warning, quality checklist, similar problems, **moderation queue for first post**, ProblemRevision |
| 3 Discovery | Explore, search, filters, bookmarks | "Needs solutions" boost, creator track-record chip, effort and help filters |
| 4 Workspace | Overview, discussion, resources, activity, participation | Interested vs Working, ETA, inactivity, **pinned clarifications**, requirement-change notices |
| 5 Solutions | Multi-artifact, versioning, evidence, instructions | **Sealed visibility**, criteria self-check, AI disclosure, license choice, file rules E.9 |
| 6 Review | Accept, reject, request changes, resolve | **Scorecard**, compare view, honorable mention, NOT_SELECTED, **appeals**, license grant, publish option |
| 7 Notifications and dashboards | Notifications, My Problems, My Solutions, community | **Reputation, tiers, badges, portfolio, reliability, creator track record**, review-timeout ladder, stale job |
| 8 Admin and security | Admin, reports, validation, audit, rate limits | Metrics dashboard (C15), malware scanning, legal pages (C12), account deletion and export |
| **Launch MVP** | — | **Phases 0–8 complete, plus seeded content in Software and AI/ML** |
| 9 Integrations | GitHub, GitLab, Colab, Figma, Hugging Face… | Unchanged; after launch feedback |
| 10 Advanced | AI assist, execution, rewards… | Rewards only via a regulated payment partner (B.6); private problems for organizations (C8) |

Each phase follows v1 §27.4: define, design, data model, backend, frontend, connect, test, review, fix, then the next phase.

## E.12 Overrides of the original PRD (Appendix A)

| v1 section | v1 said | v2 decision |
|---|---|---|
| §10.2 Solution statuses | Draft, Submitted, Under Review, Changes Requested, Revised, Accepted, Rejected | **+ Appealed, Not Selected, Withdrawn** (E.2) |
| §10.3 Problem statuses | Open, In Progress, Under Review, Resolved, Closed | **+ Draft, Pending Review, Stale, Removed** (E.1) |
| §8.4 / §10 Solutions visibility | Not specified | **Sealed until resolution; solver opt-in publishing** (E.6) |
| §4.2 Platform activity | Counts only | **Reputation, tiers, badges, portfolio, reliability, creator track record** (E.7) |
| §6.2 Common fields | No effort, criteria or "tried AI" | **Estimated effort, acceptance criteria and "already tried" are required** (D.2) |
| §6.4 Publish | Immediate | **First problem goes to moderation** (C10) |
| §9.2 Solution structure | No license or AI disclosure | **License choice, AI disclosure and criteria self-check are required** (D.5) |
| §18.1 Uploads | Limits unspecified | **Concrete limits, allowlist and signed URLs** (E.9) |
| §3 Domains | All equal at launch | **Software and AI/ML featured; others "Early access"** (C4) |
| §4.1 Accounts | No age rule | **18+ only in v1** (B.13) |

Everything else in Appendix A remains in force: the design system, reward placeholder, page list, product rules, acceptance criteria and working method.

---

# PART F — Open Questions for the Founder

These don't block Phase 0, but they need answers before the phases noted.

1. **Hosting** (before launch): Vercel plus managed Postgres (Neon or Supabase) plus Cloudflare R2, or a single VPS? Recommendation: Vercel, Neon and R2 for a low-operations MVP.
2. **Local environment** (Phase 0): Is **Docker Desktop** installed on this machine? If not, the alternatives are local PostgreSQL or a free cloud Postgres for development.
3. **Domain name and brand** (before launch): Is the domain secured? Is there a logo? Phase 0 uses a wordmark placeholder.
4. **Public browsing** (Phase 3): Can signed-out visitors browse problems? Recommendation: yes, for growth and search engines, with resource downloads requiring an account.
5. **Default license** (Phase 5): Are MIT for code and CC BY 4.0 for documents acceptable as defaults?
6. **Seeding partners** (before launch): Which colleges, communities or startups can provide the first 50–100 real problems?
7. **Legal review** (before launch): Who will review the Terms, Privacy Policy and License Terms?

---

# Research Sources

- Stack Overflow Staging Ground: https://stackoverflow.blog/2024/06/04/introducing-staging-ground-the-private-space-to-get-feedback-on-questions-before-they-re-posted/ · https://stackoverflow.blog/2024/07/12/why-we-built-staging-ground/
- Stack Overflow Question Assistant: https://stackoverflow.blog/2025/03/12/a-look-under-the-hood-how-and-why-we-built-question-assistant
- Stack Overflow decline: https://www.heise.de/en/news/Few-questions-outdated-answers-Stack-Overflow-is-in-crisis-11506173.html · https://www.thepromptindex.com/gen-ai-didnt-just-reduce-stack-overflow-answersit-shifted-what-we-lose.html
- GitHub Discussions: https://docs.github.com/en/discussions/collaborating-with-your-community-using-discussions/participating-in-a-discussion
- Kaggle progression: https://www.datacamp.com/blog/kaggle-competitions-the-complete-guide · https://en.wikipedia.org/wiki/Kaggle
- Competition winner licensing: https://kaggle.com/c/bnp-paribas-cardif-claims-management/rules · https://www.casrai.org/guides/ml-competition-authorship-kaggle-neurips-kdd-cup
- Topcoder review and appeals: https://www.topcoder.com/thrive/articles/Topcoder%20Review%20Process · https://community-app.topcoder.com/thrive/articles/Topcoder%20Scorecards
- Topcoder reliability: https://www.topcoder.com/thrive/articles/Development%20Reliability%20Ratings%20and%20Bonuses
- Algora workflow: https://docs.algora.io/bounties/workflow · https://docs.algora.io/commands
- Gitcoin: https://gitcoin.co/blog/we-listened-announcing-project-types · https://discovery-1.gitbook.io/gitcoin-kb/gitcoin-bounties/bounties-faq/how-do-i-get-started-with-bounties
- Bountysource: https://en.wikipedia.org/wiki/Bountysource · https://blog.elementary.io/goodbye-bountysource-hello-github-sponsors/
- HackerOne scope and safe harbor: https://docs.hackerone.com/en/articles/8494502-safe-harbor · https://hackerone.com/blog/signal-requirements
- Duplicates: https://www.bugcrowd.com/blog/the-three-principles-of-bug-bounty-duplicates/ · https://docs.bugcrowd.com/researchers/receiving-rewards/getting-rewarded/ · https://kb.intigriti.com/en/articles/4917102-duplicate-related-or-known-vulnerability-reports
- curl and AI slop: https://www.theregister.com/2025/05/07/curl_ai_bug_reports/ · https://thenewstack.io/drowning-in-ai-slop-reports-curl-ends-bug-bounties/
- InnoCentive / Wazoku IP: https://www.innocentive.com/challenges/wazoku-ltd-theoretical-ip-challenge-template-evaluation/ · https://support.wazoku.com/types-of-challenges
- Spec work: https://en.wikipedia.org/wiki/Speculative_work · https://signalvnoise.com/posts/1253-the-nospec-campaign-vs-crowdspring
- Upwork disputes: https://www.upwork.com/resources/upwork-dispute-process · https://support.upwork.com/hc/en-us/articles/211062068-Respond-to-an-Escrow-Dispute
- Codementor: https://support.codementor.io/en/articles/4219777
- Hackathon submissions: https://dev.to/jacklyn/how-to-make-your-devpost-submissions-not-suck-37i0 · https://guide.devfolio.co/docs/guide/participating-in-hackathons/judging-1
- Hackster: https://www.hackster.io/hackster-staff
- India DPDP Rules 2025: https://www.livelaw.in/amp/top-stories/digital-personal-data-protection-rules-2025-notified-309928 · https://www.india-briefing.com/news/dpdp-rules-2025-india-data-protection-law-compliance-40769.html

*Some figures come from secondary sources and are marked as such in the research notes. Verify current platform rules before citing exact numbers publicly.*

---

# APPENDIX A — Original PRD (v1), kept exactly as written

> The following is the founder's original document, unchanged. Part E.12 of this blueprint lists where v2 overrides it.

---

# Universal Technical Problem-Solving Platform
## Master Product Requirements & Implementation Blueprint

**Document type:** Product Requirements Document (PRD) + Technical Implementation Blueprint  
**Project status:** Initial product definition  
**Product category:** Technology collaboration and problem-solving platform  
**Design direction:** Minimal, elegant, professional, predominantly white and black with subtle green accents

---

# 1. Product Overview

## 1.1 The Idea

The platform is a technology-focused community where anyone can publish a technical problem, and other people with relevant knowledge or skills can investigate it, work on it, and submit possible solutions.

The platform is intended to support the entire technology ecosystem rather than limiting itself to software development or programming questions.

For example:

- A developer can publish a backend API problem.
- An AI/ML engineer can publish an object-detection accuracy challenge.
- A database engineer can publish a query optimization problem.
- A DevOps engineer can publish a deployment failure.
- An IoT developer can publish a sensor or firmware issue.
- A UI/UX designer can publish a usability or interface challenge.
- A cybersecurity professional can publish a defensive security problem.

Other users can discover these challenges, participate, investigate them independently or collaboratively, and submit their solutions.

The person who created the problem can review the submitted solutions, ask for changes, compare different approaches, and accept the solution that best satisfies the requirements.

## 1.2 The Core Concept

**A platform where technical problems become collaborative workspaces, and solutions become structured, reviewable deliverables.**

The platform should not operate like a conventional question-and-answer website.

A technical problem can require much more than a text response. It may require source code, an entire project, a trained AI model, a dataset, configuration files, diagrams, hardware documentation, test results, or a demonstration.

Therefore, every problem should have a dedicated workspace that supports the complete lifecycle of solving that problem.

## 1.3 Product Principles

1. **Problem-centric:** Every major interaction revolves around a technical problem and its workspace.
2. **Technology-independent:** Support different technical domains without forcing them into a programming-only workflow.
3. **Multiple solutions:** Multiple people can independently work on the same problem.
4. **Structured deliverables:** A solution can contain multiple files, links, explanations, and test results.
5. **Creator-controlled evaluation:** The problem creator reviews and decides whether a solution meets the requirements.
6. **Flexible collaboration:** Users can discuss, ask questions, share progress, and revise submissions.
7. **Extensible architecture:** New technical domains, tools, artifact types, and integrations should be addable without redesigning the entire platform.
8. **Security-first:** Uploaded files, external integrations, and future execution environments must be handled safely.

---

# 2. Product Goals and Scope

## 2.1 Primary Goals

The initial platform must allow users to:

- Create accounts and maintain technical profiles.
- Publish structured technical problems.
- Attach supporting files, links, logs, images, and other resources.
- Discover problems across different technical domains.
- Search and filter problems.
- Express interest and participate in problem workspaces.
- Submit multiple independent solutions.
- Attach multiple deliverables to a solution.
- Discuss problems and solutions.
- Request revisions and provide feedback.
- Accept a solution and resolve a problem.
- Track their own created problems and submitted solutions.
- Receive notifications about relevant activity.

## 2.2 What the Platform Is Not

The platform is not intended to replace:

- GitHub or GitLab for source-code hosting.
- Stack Overflow for conventional question-and-answer content.
- VS Code or other full development environments.
- Google Colab or Jupyter for complete notebook execution.
- Figma for professional design editing.
- Cloud providers for infrastructure hosting.

Instead, it should connect these tools through a common problem-solving workflow.

The platform should become the central place where a technical challenge is described, discovered, discussed, solved, reviewed, and resolved.

## 2.3 Initial Scope

The first implementation should focus on the core platform:

- Authentication
- User profiles
- Problem creation
- Problem discovery
- Problem workspaces
- Participation
- Solution submissions
- Artifact attachments
- Discussion
- Reviews and acceptance
- Notifications
- Dashboards
- Administration and moderation

Advanced integrations, AI-based problem analysis, online execution, monetary rewards, and advanced collaboration tools are future capabilities.

---

# 3. Supported Technical Domains

The platform must support a flexible technical taxonomy.

A problem can belong to one primary domain and multiple secondary categories or technology tags.

## 3.1 Software Engineering

Examples:

- Frontend development
- Backend development
- Full-stack development
- Mobile applications
- API development
- Bug fixing
- Performance optimization
- System architecture
- Code refactoring
- Testing and debugging

## 3.2 Artificial Intelligence and Machine Learning

Examples:

- Computer vision
- Object detection
- Object classification
- Object tracking
- Image processing
- NLP
- LLM applications
- Model training
- Model fine-tuning
- Dataset preparation
- Model evaluation
- MLOps
- AI integration

## 3.3 Data Engineering and Databases

Examples:

- SQL and NoSQL
- Database design
- Query optimization
- Data pipelines
- ETL
- Data processing
- Data warehousing
- Data analytics
- Data quality

## 3.4 Cloud, DevOps and Infrastructure

Examples:

- AWS, Azure and Google Cloud
- Docker
- Kubernetes
- CI/CD
- Server configuration
- Deployment problems
- Infrastructure as Code
- Monitoring
- Logging
- Performance and scaling

## 3.5 Cybersecurity and Networking

Examples:

- Network troubleshooting
- Network architecture
- Application security
- Defensive security testing
- Authentication
- Access control
- Firewall configuration
- Vulnerability assessment
- Security monitoring

Security-related challenges must have clear authorization and scope. The platform must not become a place for unauthorized access, malware distribution, or harmful exploitation.

## 3.6 IoT, Embedded Systems and Hardware

Examples:

- Arduino
- ESP32
- Raspberry Pi
- Firmware development
- Sensors
- Hardware debugging
- PCB and circuit design
- Robotics
- Embedded communication
- Hardware simulation

## 3.7 UI/UX and Product Engineering

Examples:

- UI design
- UX research
- Responsive design
- Accessibility
- Design systems
- Prototyping
- Usability testing
- Interface optimization

## 3.8 Future Domains

The taxonomy must be expandable to support:

- Technical research
- CAD and 3D design
- Electronics
- Robotics
- Scientific computing
- Simulation
- Automation
- Other emerging technology disciplines

**Important:** Domains and tags must be database-driven or otherwise configurable. Do not hardcode the entire taxonomy into frontend components.

---

# 4. User Accounts and Roles

## 4.1 One Account, Multiple Activities

There should not be separate account types for problem creators and problem solvers.

A single user can:

- Create problems.
- Solve other people's problems.
- Participate in discussions.
- Submit solutions.
- Review solutions to their own problems.
- Maintain a technical profile.

The user's role is determined by the action they perform in a particular problem workspace.

## 4.2 User Profile

Every user should have a public profile containing:

### Basic Information

- Profile picture
- Full name or display name
- Username
- Short introduction
- Location (optional)
- Website or portfolio (optional)
- GitHub or other professional links (optional)

### Technical Information

- Technical domains
- Skills
- Programming languages
- Frameworks
- Tools and technologies
- Areas of interest
- Experience description (optional)

### Platform Activity

- Problems created
- Solutions submitted
- Accepted solutions
- Contributions
- Discussion activity

### Reward Section — Future Placeholder Only

Include a section titled **Reward** in the profile.

For the initial implementation:

- Display one simple placeholder reward entry or reward card.
- Label the section as a future feature.
- Do not implement payment functionality.
- Do not implement escrow, deposits, reward calculations, withdrawals, or reward distribution.
- Do not build a reward-management dashboard.
- Do not make rewards a requirement for creating or solving problems.

The section should be designed so that a proper reward system can be added later without changing the profile structure.

---

# 5. Main Application Navigation

The authenticated application should have a clean, consistent navigation system.

## 5.1 Main Navigation

Recommended sidebar or navigation items:

1. Home
2. Explore Problems
3. My Problems
4. My Solutions
5. Bookmarks
6. Community
7. Notifications
8. Profile

A prominent **Post a Problem** action should be available throughout the authenticated application.

## 5.2 Home Dashboard

The home page should provide a useful overview rather than simply displaying a list of random problems.

Suggested sections:

- Welcome section
- Quick Post a Problem action
- Recommended problems
- Recently active problems
- Problems matching the user's technical interests
- Recent activity
- My ongoing work
- My recently created problems

The dashboard should be useful to both people who create challenges and people who solve them.

---

# 6. Problem Creation System

This is one of the most important modules.

The platform must not use one generic form for every type of technical problem.

The creation process should begin by identifying what kind of problem the user wants to publish. Based on the selection, the platform can display appropriate fields.

## 6.1 Step One: Select Problem Type

When a user clicks **Post a Problem**, show a structured selection screen.

Initial problem types:

1. Bug / Error
2. Development / Feature Request
3. Optimization
4. Architecture / System Design
5. AI / Machine Learning
6. Data Engineering / Database
7. DevOps / Infrastructure
8. Cybersecurity
9. Networking
10. IoT / Hardware
11. UI/UX
12. Technical Research

A problem type and a technical domain are related but not identical.

For example, a bug can occur in AI, backend development, IoT, or infrastructure. The system should allow a suitable combination of type, domain, and technology tags.

## 6.2 Step Two: Common Problem Information

Every problem should have the following common fields.

### A. Identification

- Problem title
- Short summary
- Primary domain
- Problem type
- Technology stack
- Related technology tags
- Difficulty level (optional or creator-estimated)

### B. Problem Description

- What is the problem?
- What is the intended goal?
- What is currently happening?
- What should happen instead?
- What has already been attempted?
- What constraints should solvers understand?

### C. Expected Outcome

The creator should clearly explain what a successful solution should achieve.

Examples:

- Fix a specific application error.
- Improve detection accuracy.
- Reduce API response time.
- Resolve a deployment failure.
- Design a working circuit.
- Provide an accessible UI prototype.

### D. Supporting Resources

Allow the creator to attach or reference:

- Images
- Screenshots
- Videos
- Logs
- Documents
- PDFs
- Code snippets
- ZIP files
- GitHub/GitLab repositories
- Datasets
- Model files
- Configuration files
- Architecture diagrams
- External documentation

The resource system must support multiple attachments and links.

### E. Type of Help Required

The creator should be able to indicate the expected level of help:

1. **Explanation:** Understand the problem and receive a technical explanation.
2. **Technical Solution:** Receive corrected code, configurations, designs, or another technical deliverable.
3. **Complete Implementation:** Have a solver investigate and produce a more complete implementation.

These options should communicate expectations, not restrict the format of a submitted solution.

## 6.3 Step Three: Domain-Specific Fields

Based on the selected domain, show additional relevant fields.

Examples:

**AI/ML**
- Model or algorithm
- Dataset information
- Training environment
- Current evaluation metrics
- Expected accuracy or performance
- Framework and library versions
- Hardware constraints

**Software Engineering**
- Repository URL
- Programming language
- Framework
- Runtime environment
- Error messages
- Steps to reproduce
- Expected application behavior

**DevOps**
- Cloud provider
- Deployment environment
- Container configuration
- CI/CD details
- Relevant logs
- Infrastructure constraints

**IoT/Hardware**
- Board or microcontroller
- Sensor model
- Hardware components
- Wiring details
- Firmware environment
- Circuit diagrams
- Serial logs

**UI/UX**
- Target users
- Design objective
- Screenshots or existing prototype
- Platform and screen requirements
- Accessibility requirements

These are examples of templates. The design must allow new fields and templates to be introduced later.

## 6.4 Step Four: Preview and Publish

Before publishing, display a complete preview.

The creator should be able to:

- Review the title and description.
- Verify tags and domain.
- Review attachments.
- Edit any section.
- Publish the problem.

After publication, create a dedicated Problem Workspace.

## 6.5 Problem Editing

The creator should be able to edit the problem description and supporting information.

However:

- Preserve the activity history.
- Record meaningful changes.
- Notify participants when important requirements change.
- Avoid silently changing requirements after solutions have been submitted.

---

# 7. Explore Problems and Discovery

The Explore Problems page is the main discovery area for solvers.

## 7.1 Problem Cards

Each problem card should display:

- Problem title
- Short description
- Primary domain
- Technology tags
- Difficulty (if provided)
- Creator information
- Publication date
- Number of participants
- Number of submitted solutions
- Discussion activity
- Current status

Cards should be compact, readable, and consistent.

## 7.2 Search

Support searching by:

- Problem title
- Description
- Technology
- Programming language
- Framework
- Domain
- Problem type

Search should eventually support more advanced relevance ranking.

## 7.3 Filters

Initial filters:

- Domain
- Problem type
- Technology
- Difficulty
- Status
- Date created

## 7.4 Sorting

Initial sorting options:

- Newest
- Recently active
- Most discussed
- Most solutions
- Recently updated

## 7.5 Future Discovery Improvements

Later, introduce:

- Personalized recommendations
- Skill-based matching
- Followed technologies
- Recommended problems based on previous activity
- Advanced search and semantic discovery

---

# 8. Problem Workspace

The Problem Workspace is the central feature of the entire product.

A problem must not behave like a simple text post. It must have its own structured environment.

## 8.1 Workspace Layout

Every problem should open into a dedicated page with these major sections:

1. Overview
2. Solutions
3. Discussion
4. Resources
5. Activity

These can be implemented as tabs or clearly separated sections.

## 8.2 Overview

The overview contains:

- Problem title
- Full description
- Problem type and domain
- Technology stack
- Expected outcome
- Constraints
- Creator details
- Supporting resources
- Current status
- Participation information

The creator should have management controls.

Other users should have participation controls.

## 8.3 Participation

Users should be able to select **I'm Interested** or **Start Working**.

This registers their participation.

Important rules:

- Participation must not be exclusive.
- Multiple people can work on the same problem.
- Each solver can independently submit a solution.
- Users can leave or withdraw from participation.
- Participation does not automatically mean a solution has been submitted.

A participant list should be visible in the workspace.

## 8.4 Solutions

This section lists every submitted solution.

Each solution card should display:

- Solver information
- Solution title
- Short summary
- Submission date
- Solution status
- Number of attached artifacts
- Revision information
- Relevant review status

The creator should be able to open each solution independently and compare submissions.

## 8.5 Discussion

Discussion must remain separate from formal solutions.

The discussion section supports:

- General comments
- Clarifying questions
- Replies
- Technical suggestions
- Mentions
- Discussion updates

A question or comment should not automatically become a formal solution.

## 8.6 Resources

Display all resources supplied by the creator in one organized area.

Examples:

- Repository links
- Source files
- Images
- Logs
- Documents
- Datasets
- Videos
- Technical references

Resources should be clearly distinguished from solver-submitted deliverables.

## 8.7 Activity Timeline

Display important workspace events chronologically.

Examples:

- Problem created
- Problem edited
- User joined
- Discussion started
- Solution submitted
- Solution revised
- Review requested
- Solution accepted
- Problem resolved
- Problem closed

The activity timeline should provide transparency and help users understand the history of the problem.

---

# 9. Universal Solution Submission System

This is another core architectural requirement.

The platform must not create a separate solution engine for every technical domain.

Instead, create one universal solution system that supports different deliverable types.

## 9.1 Solution vs. Artifact

These are two different concepts.

**Solution:** A complete proposal or attempt to solve the problem.

**Solution Artifact:** An individual file, link, document, model, diagram, or other deliverable attached to that solution.

One solution may contain many artifacts.

For example, an AI/ML solution might contain:

- Explanation
- Training notebook
- Model weights
- Dataset preprocessing scripts
- Training configuration
- Evaluation metrics
- Inference screenshots
- Demo video
- Execution instructions

All of these belong to one logical solution.

## 9.2 Solution Submission Structure

A solution should contain:

### A. Basic Information

- Solution title
- Short summary
- Detailed explanation
- Approach used
- Important decisions
- Limitations

### B. Deliverables

Allow multiple artifacts in one submission.

Initial artifact families:

**Code**
- Python
- Java
- JavaScript
- TypeScript
- C/C++
- SQL
- Shell scripts
- Other source files

**Projects**
- ZIP files
- Project folders or archives
- GitHub/GitLab repository links
- Patch files

**Documents**
- PDF
- Markdown
- Technical reports
- Documentation

**Data**
- CSV
- JSON
- Dataset references
- Database schemas

**AI/ML**
- Model weights
- Notebooks
- Training configurations
- Evaluation reports
- Inference examples

**Infrastructure**
- Dockerfiles
- Docker Compose files
- YAML
- Terraform
- Configuration files

**API**
- OpenAPI specifications
- Postman collections
- Request/response examples

**Design and Hardware**
- SVG
- Diagrams
- Figma links
- CAD files
- Circuit diagrams
- Wiring documentation

**Media and Evidence**
- Images
- Videos
- Audio
- Screenshots
- Logs
- Benchmarks
- Test reports

The artifact system should be extensible. Do not assume this list will remain fixed.

## 9.3 Multiple Submission Methods

Users should be able to submit solutions in three ways.

**Method A: Upload**

Upload files directly to the platform.

**Method B: External Link**

Provide links to:

- GitHub/GitLab
- Google Colab
- Jupyter notebooks
- Figma
- Hugging Face
- Other relevant technical services

**Method C: Explanation Only**

Submit a detailed explanation when a file or external project is not necessary.

A solution can combine all three methods.

## 9.4 Solution Versioning

Solvers should be able to revise an existing submission.

For example:

- Version 1: Initial implementation
- Version 2: Bug fixed
- Version 3: Performance improved

Preserve previous versions and their review history.

The creator should be able to see what changed between revisions.

## 9.5 Submission Instructions

A solution should optionally include:

- Dependencies
- Installation steps
- Execution commands
- Environment requirements
- Testing instructions
- Expected output
- Known limitations

This is particularly important for complete implementations and technical projects.

---

# 10. Solution Review and Acceptance

Submitting a solution and accepting a solution are different actions.

The platform must preserve that distinction.

## 10.1 Creator Review Actions

The creator should have the following actions:

1. **Accept Solution:** The solution satisfies the requirements.
2. **Request Changes:** The solver should modify or improve the submission.
3. **Reject Solution:** The submission does not satisfy the requirements.
4. **Close Problem:** The problem is no longer accepting work or has been canceled.

A creator should be encouraged to provide feedback when requesting changes or rejecting a submission.

## 10.2 Solution Statuses

Suggested solution statuses:

- Draft
- Submitted
- Under Review
- Changes Requested
- Revised
- Accepted
- Rejected

The system must preserve previous states in the solution history.

## 10.3 Problem Statuses

Suggested problem statuses:

- Open
- In Progress
- Under Review
- Resolved
- Closed

Meaning:

**Open:** Available for participation and submissions.

**In Progress:** One or more users are working on it.

**Under Review:** The creator is evaluating one or more submissions.

**Resolved:** The creator has accepted a solution and considers the problem solved.

**Closed:** The problem is no longer accepting work, for example because it was canceled or became outdated.

Multiple solvers can work simultaneously. Therefore, In Progress must not mean that only one person owns the problem.

## 10.4 Acceptance Rules

- Only the problem creator or an authorized manager can accept a solution.
- Acceptance should be recorded with a timestamp.
- The accepted solution must remain visible.
- Other submissions should not be deleted.
- The activity timeline must record the acceptance.
- A resolved problem should clearly identify the accepted solution.

The platform should initially support one accepted solution per problem. A future enhancement can allow multiple accepted approaches when the creator explicitly wants that behavior.

---

# 11. Domain-Specific Solution Examples

The universal solution system must be demonstrated through different technical workflows.

## 11.1 Software Engineering Example

A creator publishes a backend API bug.

They attach:

- GitHub repository
- Error logs
- API documentation
- Database schema
- Steps to reproduce

A solver submits:

- Explanation
- Corrected source code
- Patch or pull request
- Test cases
- Documentation

The creator reviews the changes and accepts or requests revisions.

## 11.2 AI/ML Example

A creator publishes an object-detection accuracy problem.

They attach:

- Dataset reference
- Current model
- Training configuration
- Evaluation results
- Sample images or videos
- Hardware constraints

A solver submits:

- Model weights
- Training notebook
- Preprocessing scripts
- Dataset improvements
- Training configuration
- Precision, recall and mAP
- Confusion matrix
- Inference demo
- Reproduction instructions

The creator can compare multiple approaches, such as changing the architecture, improving the dataset, adjusting training, or improving the inference pipeline.

## 11.3 DevOps Example

A creator publishes a deployment failure.

They attach:

- Dockerfile
- Compose configuration
- Deployment logs
- CI/CD workflow
- Environment information

A solver submits:

- Corrected configuration
- Deployment workflow
- Infrastructure files
- Testing evidence
- Deployment instructions

## 11.4 IoT/Hardware Example

A creator publishes a sensor communication problem.

They attach:

- Board model
- Sensor model
- Firmware
- Wiring photographs
- Serial monitor logs
- Circuit diagram

A solver submits:

- Updated firmware
- Wiring diagram
- Corrected pin configuration
- Simulation
- Test evidence
- Hardware documentation

## 11.5 UI/UX Example

A creator publishes a mobile interface usability problem.

They attach:

- Existing screenshots
- User requirements
- Current design
- Target device information

A solver submits:

- Revised design
- Figma prototype
- Design explanation
- Responsive screenshots
- Accessibility considerations
- Usability testing evidence

These examples demonstrate why the platform needs a universal workspace with flexible domain-specific capabilities.

---

# 12. External Integrations

The platform should connect to tools that technical users already work with.

It should not force everyone to move their entire workflow into the website.

Integrations should be modular and optional.

## 12.1 Priority Integrations

### GitHub / GitLab

Potential capabilities:

- Connect a repository
- Reference issues
- Import repository information
- Link commits and branches
- Submit pull requests
- View pull-request status
- Link code reviews

### Jupyter / Google Colab

Potential capabilities:

- Link notebooks
- Reference training experiments
- Link evaluation results
- Share reproducible workflows

### Docker

Potential capabilities:

- Attach Dockerfiles
- Attach Compose configurations
- Display environment instructions
- Reference container builds

### Postman / API Tools

Potential capabilities:

- Attach collections
- Link API specifications
- Display example requests and responses

### Figma

Potential capabilities:

- Link design files
- Reference prototypes
- Review design versions where supported

### Hugging Face

Potential capabilities:

- Reference models
- Reference datasets
- Link model cards
- Link inference demonstrations

## 12.2 Future Integrations

- Kaggle
- AWS
- Azure
- Google Cloud
- Arduino
- PlatformIO
- KiCad
- MATLAB
- Simulink
- Terraform
- Sentry

## 12.3 Integration Principles

- Integrations must be optional.
- Users must authorize access.
- Store connection information securely.
- Request only the permissions needed.
- Do not assume every service provides the same API capabilities.
- Provide ordinary file and link submission when an integration is unavailable.

The core platform must work even when no external integration is connected.

---

# 13. Working Outside and Inside the Platform

The platform should support three working modes.

## 13.1 External Working Mode

Users download files, clone repositories, or open links and work in their preferred tools.

Examples:

- VS Code
- PyCharm
- Google Colab
- Jupyter
- Figma
- Arduino IDE

They return to the platform to submit deliverables.

This is the primary initial workflow.

## 13.2 Integration-Based Working Mode

Users connect supported tools and reference their work through authorized integrations.

For example, a solver can submit a GitHub pull request and link it to the solution.

## 13.3 In-Platform Working Mode — Future

Potential tools:

- Basic code editor
- File viewer
- Notebook viewer
- API testing interface
- Diagram editor
- Collaborative notes
- Basic code execution

Do not attempt to recreate a complete VS Code, Colab, or Figma environment.

Build only the tools that provide meaningful value to the platform.

---

# 14. Technical Verification and Evidence

A solution should be reviewable and, where possible, verifiable.

However, not every domain can be tested in the same way.

## 14.1 Verification Categories

Keep these concepts separate:

- Submitted
- Reviewed
- Tested
- Verified
- Accepted

For example, a creator can review a solution without having tested it.

A solution can pass an automated test but still fail to meet the problem's real requirements.

## 14.2 Domain-Specific Verification

**Software**
- Unit tests
- Integration tests
- Build results
- Code review
- Runtime behavior

**AI/ML**
- Precision
- Recall
- mAP
- Validation metrics
- Test-set results
- Inference examples
- Reproducibility

**DevOps**
- Configuration validation
- Deployment tests
- Service health
- Logs

**Cybersecurity**
- Authorized reproduction evidence
- Impact documentation
- Remediation validation

**IoT/Hardware**
- Firmware compilation
- Circuit simulation
- Wiring evidence
- Physical test results

**UI/UX**
- Responsive behavior
- Accessibility
- Prototype review
- Usability testing

**Data Engineering**
- Query correctness
- Data quality
- Performance benchmarks
- Schema consistency

## 14.3 Verification Design

Do not force a single verification checklist on every problem.

Allow the problem type to suggest relevant verification fields.

Initially, verification can be manual: the solver supplies evidence and the creator reviews it.

Automated verification can be added incrementally.

---

# 15. Notifications

Notifications should keep users informed without overwhelming them.

Initial notification events:

- Someone joined your problem.
- Someone commented on your problem.
- Someone replied to your comment.
- Someone submitted a solution.
- A solution received feedback.
- A solution was accepted or rejected.
- A solver submitted a revision.
- A problem you participate in was updated.
- Someone mentioned you.

Users should be able to:

- View notifications.
- Mark notifications as read.
- Open the related problem or solution.
- See unread notification counts.

Email notifications can be introduced later.

---

# 16. Bookmarks and Community

## 16.1 Bookmarks

Users should be able to bookmark problems they want to revisit.

A dedicated Bookmarks page should list saved problems.

Bookmarking must not be confused with participation.

## 16.2 Community

The Community area can provide a broader view of platform activity.

Potential initial sections:

- Recent discussions
- Recently resolved problems
- Active technical topics
- Contributions from users

Keep this section connected to actual problem-solving activity rather than turning it into an unrelated social media feed.

---

# 17. Administration and Moderation

An administrative area is necessary even in the initial version.

## 17.1 Admin Capabilities

- View users
- View published problems
- View submitted solutions
- Review reported content
- Remove harmful or prohibited content
- Suspend accounts when necessary
- Manage domains and categories
- Manage technology tags
- Review suspicious activity
- View basic platform statistics

## 17.2 Reporting

Users should be able to report:

- Spam
- Fake problems
- Abusive behavior
- Malicious files
- Unauthorized security challenges
- Misleading content
- Inappropriate submissions

## 17.3 Moderation Principles

- Preserve useful technical discussions where possible.
- Provide clear reporting reasons.
- Maintain an administrative audit trail.
- Avoid allowing reported content to disappear without an administrative record.
- Protect users from malicious uploads and harmful external links.

---

# 18. Security and File Management

The platform will accept many types of files, so file security is a core requirement.

## 18.1 Upload Security

Implement:

- File type validation
- File size limits
- Safe filename handling
- MIME type validation
- Access control
- Private file storage where appropriate
- Malware scanning where available
- Safe download handling
- Upload and download authorization

Do not trust file extensions alone.

## 18.2 Execution Security

The initial platform should not execute arbitrary uploaded code on its main application server.

If online execution is introduced later, use an isolated execution environment with:

- CPU limits
- Memory limits
- Execution timeouts
- Temporary storage
- Network restrictions
- Process isolation
- Dependency controls
- Cleanup after execution

## 18.3 External Integrations

- Encrypt sensitive tokens.
- Apply least-privilege access.
- Provide connection revocation.
- Validate external URLs.
- Do not expose private repository content to unauthorized users.
- Keep secrets out of public problem descriptions and solution artifacts.

## 18.4 Privacy

- Users should control which profile information is public.
- Private resources must not become publicly accessible through guessed URLs.
- Access to problem resources should follow workspace permissions.
- Administrative actions should be logged.

---

# 19. Recommended Technical Architecture

## 19.1 Architecture Choice

Start with a **modular monolith**.

Do not begin with microservices.

The platform has many modules, but they are closely related. A modular monolith provides a cleaner initial development process and reduces operational complexity.

The application should still have clear module boundaries so that individual components can evolve independently.

## 19.2 Application Layers

### Layer 1: Presentation

- Public landing page
- Authentication pages
- Home dashboard
- Explore Problems
- Problem creation
- Problem Workspace
- User profile
- Notifications
- Admin dashboard

### Layer 2: Core Application

- Authentication
- User profiles
- Problem management
- Domain and category management
- Participation
- Solution management
- Artifact management
- Discussion
- Reviews
- Notifications
- Bookmarks
- Search
- Activity history

### Layer 3: Technical Services

- File storage
- External integrations
- Search indexing
- Background jobs
- Verification services
- Future AI assistance
- Future isolated execution
- Security and moderation

### Layer 4: Data and Infrastructure

- Relational database
- Object storage
- Cache where necessary
- Search index when needed
- Application logs
- Monitoring
- Backups

## 19.3 Suggested Technology Stack

The exact stack can be finalized before development, but the following is a suitable starting point.

**Frontend**
- Next.js
- React
- TypeScript
- Tailwind CSS
- A consistent component system

**Backend**
- Next.js server functionality or a dedicated backend
- REST APIs initially
- WebSockets or real-time services when justified

**Database**
- PostgreSQL
- Prisma ORM

**File Storage**
- S3-compatible object storage or an equivalent managed storage service

**Authentication**
- Secure session-based authentication or a suitable authentication provider

**Background Tasks**
- A job queue for notifications, scanning, and asynchronous processing as the application grows

**Deployment**
- Frontend and backend hosting
- Managed PostgreSQL
- Managed object storage
- Secure environment-variable management

The stack should remain modular. The product requirements are more important than committing to a particular hosting provider at this stage.

---

# 20. Initial Database Design

The database must represent problems, solutions, and their deliverables separately.

The following is the initial logical data model. Exact columns, indexes, and constraints should be finalized during implementation.

## 20.1 Core Entities

### User
Stores authentication identity and account information.

### UserProfile
Stores display name, biography, profile picture, public links, and profile information.

### UserSkill
Stores the user's technical skills.

### Domain
Stores the primary technical domains.

### Category
Stores expandable categories and problem types.

### Technology
Stores technology tags such as Python, React, YOLO, Docker, PostgreSQL, and ESP32.

### Problem
Stores the main problem information, creator, status, type, and expected outcome.

### ProblemTechnology
Connects problems with multiple technology tags.

### ProblemResource
Stores files, external links, and resources attached by the creator.

### WorkspaceParticipant
Records which users participate in a problem.

### Solution
Stores a solver's logical solution submission.

### SolutionArtifact
Stores individual deliverables attached to a solution.

### SolutionVersion
Stores previous versions and revision history.

### SolutionEvidence
Stores testing, benchmarking, and verification evidence.

### Review
Stores creator feedback, review status, and acceptance information.

### Discussion
Stores workspace discussions.

### Comment
Stores comments and replies.

### Bookmark
Stores saved problems.

### Notification
Stores user notifications.

### ProblemActivity
Stores chronological workspace events.

### IntegrationConnection
Stores authorized external-service connections.

### Report
Stores content reports for moderation.

## 20.2 Important Relationships

- One user can create many problems.
- One user can participate in many problems.
- One problem can have many participants.
- One problem can have many solutions.
- One user can submit many solutions.
- One solution can contain many artifacts.
- One solution can have many versions.
- One solution can have multiple evidence records.
- One problem can have many discussions and comments.
- One problem can have many activity records.
- One user can bookmark many problems.

## 20.3 Important Design Decision

Keep these entities separate:

**ProblemResource** — material supplied by the problem creator.

**Solution** — a solver's proposal.

**SolutionArtifact** — an individual deliverable supplied as part of that proposal.

**SolutionEvidence** — evidence used to demonstrate testing or verification.

Do not combine all these into one generic file table without clear relationships and ownership.

## 20.4 Future Reward Data

Do not build a reward transaction system in the initial database.

The profile's Reward section can display a static placeholder without requiring a reward database, wallet, transaction table, or payment provider.

Future reward entities can be designed when that feature is approved.

---

# 21. UI/UX and Visual Design System

The platform should look like a polished professional technology product.

It should be visually calm, structured, minimal, and easy to navigate.

## 21.1 Overall Visual Direction

Use a predominantly:

- White background
- Black or near-black text
- Soft gray borders
- Light gray surfaces
- Subtle green accents

Avoid unnecessary bright colors.

Do not use multiple unrelated accent colors across the application.

The green accent should be used sparingly for meaningful actions and positive states.

## 21.2 Suggested Palette

| Purpose | Suggested color |
|---|---|
| Main background | `#FFFFFF` |
| Primary text | `#171717` |
| Secondary text | `#737373` |
| Borders | `#E5E5E5` |
| Subtle surface | `#F7F7F7` |
| Light green surface | `#F0F7F1` |
| Green accent | `#527D5B` |
| Success text | `#3F7650` |

These are starting values, not restrictions.

## 21.3 Layout

Use:

- Clean spacing
- Consistent margins
- Well-defined content widths
- Subtle card borders
- Small corner radii
- Clear typography
- Consistent buttons
- Minimal shadows
- Responsive layouts

Avoid excessive cards nested inside cards.

Avoid unnecessary gradients, decorative color blocks, animated backgrounds, and oversized icons.

## 21.4 Typography

Use a modern, readable sans-serif font.

Establish a consistent hierarchy:

- Page title
- Section title
- Card title
- Body text
- Supporting metadata

Technical content such as code, logs, and file names should use a monospace font.

## 21.5 Buttons

Primary actions should use dark backgrounds with white text.

Secondary actions should use white backgrounds with subtle borders.

Use light green sparingly for success-related actions or selected positive states.

## 21.6 Status Indicators

Use restrained status labels.

Examples:

- Open
- In Progress
- Under Review
- Resolved
- Closed

Avoid giving every category and tag a different bright color.

## 21.7 Responsive Design

The platform must work properly on:

- Desktop
- Laptop
- Tablet
- Mobile

The desktop experience can prioritize a sidebar and wider technical workspace.

On mobile, navigation and workspace sections should adapt to a compact layout.

## 21.8 Design Consistency

Create reusable components for:

- Buttons
- Inputs
- Dropdowns
- Tags
- Status labels
- Problem cards
- Solution cards
- Profile headers
- File attachments
- Dialogs
- Tabs
- Empty states
- Loading states
- Error states

The same component should look and behave consistently throughout the application.

---

# 22. Complete Application Pages

The initial application should contain the following pages.

## Public Pages

1. Landing page
2. About / How it works
3. Explore public problems (if public browsing is enabled)
4. Sign up
5. Login
6. Password recovery

## Authenticated Pages

1. Home dashboard
2. Explore Problems
3. Post a Problem
4. Edit Problem
5. Problem Workspace
6. Solution Detail
7. My Problems
8. My Solutions
9. Bookmarks
10. Community
11. Notifications
12. User Profile
13. Edit Profile
14. Settings

## Administrative Pages

1. Admin dashboard
2. User management
3. Problem management
4. Report management
5. Domain and category management
6. Moderation history

These pages should be built around reusable layouts and components, not independently designed as unrelated screens.

---

# 23. End-to-End User Journeys

## Journey A: A User Creates a Problem

1. User signs in.
2. Opens the Home dashboard.
3. Clicks Post a Problem.
4. Selects a problem type.
5. Selects a domain and technologies.
6. Fills in the problem description.
7. Adds the expected outcome and constraints.
8. Uploads resources or adds external links.
9. Reviews the preview.
10. Publishes the problem.
11. The platform creates its Problem Workspace.
12. Other users can discover it.
13. The creator receives notifications when relevant activity occurs.

## Journey B: A User Solves a Problem

1. User signs in.
2. Opens Explore Problems.
3. Searches or filters for a relevant challenge.
4. Opens a problem.
5. Reads the description and resources.
6. Clicks I'm Interested or Start Working.
7. Asks questions if clarification is needed.
8. Works in an external tool or supported integration.
9. Prepares a Solution Package.
10. Adds an explanation and deliverables.
11. Submits the solution.
12. Tracks its review status.
13. Revises it if changes are requested.

## Journey C: A Creator Reviews a Solution

1. Creator receives a notification.
2. Opens the Problem Workspace.
3. Navigates to Solutions.
4. Opens the submitted solution.
5. Reviews its explanation and artifacts.
6. Checks testing evidence where appropriate.
7. Accepts, rejects, or requests changes.
8. If changes are requested, the solver submits a new version.
9. If accepted, the platform records the decision.
10. The problem can be marked Resolved.
11. The activity timeline is updated.

## Journey D: A User Maintains Their Profile

1. User opens Profile.
2. Adds skills and technologies.
3. Adds a biography and external links.
4. Reviews created problems and solutions.
5. Views accepted contributions.
6. Sees the Reward section placeholder for future functionality.

---

# 24. Development Roadmap: Step-by-Step Implementation

The website should be built incrementally.

Do not attempt to implement every advanced capability in the first development cycle.

Each phase should produce a working and testable application.

## Phase 0 — Product and Project Foundation

**Goal:** Establish the project structure and design foundation.

Tasks:

- Finalize the initial technology stack.
- Create the repository and project structure.
- Establish frontend and backend conventions.
- Configure environment variables.
- Connect the database.
- Create the initial application layout.
- Establish typography, colors, spacing, and reusable UI components.
- Build the responsive navigation.
- Set up development and deployment environments.

**Completion condition:** The application runs, the design system is consistent, and the base architecture is ready.

## Phase 1 — Authentication and User Profiles

**Goal:** Make the platform usable by real accounts.

Tasks:

- Registration
- Login
- Logout
- Password recovery
- Session management
- Protected routes
- Profile creation
- Profile editing
- Skills and technology tags
- Public profile view
- Profile activity sections
- Reward placeholder section

**Completion condition:** Users can create accounts, sign in, edit their profiles, and view other profiles.

## Phase 2 — Domains and Problem Creation

**Goal:** Allow users to publish structured technical challenges.

Tasks:

- Domain management
- Problem type management
- Technology tags
- Problem creation flow
- Dynamic domain-specific fields
- Problem descriptions
- Resource uploads and links
- Expected outcomes
- Preview
- Publish
- Edit problem
- Problem status management

**Completion condition:** Users can publish and manage real technical problems.

## Phase 3 — Explore and Discovery

**Goal:** Make published problems discoverable.

Tasks:

- Explore Problems page
- Problem cards
- Search
- Filters
- Sorting
- Pagination or incremental loading
- Problem detail navigation
- Bookmark functionality

**Completion condition:** Users can reliably find relevant problems and save them.

## Phase 4 — Problem Workspace

**Goal:** Build the central collaborative problem environment.

Tasks:

- Workspace layout
- Overview
- Resources
- Participants
- Start Working / I'm Interested
- Discussion
- Comments and replies
- Activity timeline
- Workspace permissions

**Completion condition:** A problem has a complete workspace where multiple users can participate and communicate.

## Phase 5 — Universal Solution System

**Goal:** Allow solvers to submit complete technical solutions.

Tasks:

- Create solution
- Solution title and explanation
- Multiple artifact attachments
- External links
- Code and document display
- File previews where supported
- Solution detail page
- Solution versioning
- Execution instructions
- Testing evidence

**Completion condition:** One solution can contain multiple types of deliverables and revisions.

## Phase 6 — Review and Acceptance

**Goal:** Complete the problem-solving lifecycle.

Tasks:

- Solution status management
- Creator review interface
- Request changes
- Reject solution
- Accept solution
- Revision workflow
- Accepted solution indicator
- Problem resolution
- Review history
- Activity updates

**Completion condition:** A creator can review multiple submissions, request changes, accept a solution, and resolve a problem.

## Phase 7 — Notifications and Dashboards

**Goal:** Make platform activity manageable.

Tasks:

- Notification system
- Unread counts
- Related-page navigation
- My Problems
- My Solutions
- Community activity
- Profile activity
- Dashboard recommendations based on available information

**Completion condition:** Users can track their work and receive relevant updates.

## Phase 8 — Administration and Security

**Goal:** Prepare the application for broader usage.

Tasks:

- Admin dashboard
- User management
- Report management
- Content moderation
- Upload validation
- Access-control review
- Audit history
- Rate limiting
- Abuse prevention
- Secure file access
- Error handling

**Completion condition:** Administrators can manage platform activity and the core workflows meet baseline security requirements.

## Phase 9 — External Integrations

**Goal:** Connect the platform to the technical tools people already use.

Prioritize:

1. GitHub
2. GitLab
3. Google Colab / Jupyter links
4. Figma
5. Hugging Face
6. Docker-related artifacts
7. API tooling

**Completion condition:** Users can connect supported services or reference their work through authorized integrations without making those integrations mandatory.

## Phase 10 — Advanced Capabilities

These are future enhancements, not requirements for the first release.

Potential additions:

- AI-assisted problem classification
- AI-generated problem summaries
- Technology-based recommendations
- AI-assisted solution comparison
- Automated technical verification
- Isolated code execution
- Advanced collaboration
- Reputation and contribution analytics
- Advanced fraud prevention
- Monetary reward system
- Reward distribution and payment infrastructure

Do not begin these until the core platform is stable and validated.

---

# 25. Important Product Rules

These rules should remain consistent throughout development.

1. One user account can create and solve problems.
2. A problem can have multiple participants.
3. A problem can receive multiple independent solutions.
4. Participation does not mean exclusive ownership.
5. Discussion comments are not formal solution submissions.
6. One solution can contain multiple artifacts.
7. A solution submission does not automatically mean acceptance.
8. Solution revisions must preserve history.
9. Only authorized users can accept or manage a problem.
10. A resolved problem must identify its accepted solution.
11. Creator-provided resources and solver-provided artifacts must remain distinct.
12. Integrations must be optional.
13. The application must support new technical domains without major architectural changes.
14. Arbitrary uploaded code must never run on the main application server.
15. Monetary rewards are not part of the initial implementation.
16. The Reward section on the profile is a placeholder only.
17. The UI must remain visually consistent and predominantly white, black, gray, and subtle green.

---

# 26. Initial Release Acceptance Criteria

The first complete release should be considered ready when the following end-to-end flow works reliably.

### Account and Profile

- A user can register and sign in.
- A user can edit their profile.
- A user can add technical skills.
- A user can view another user's profile.

### Problem Creation

- A user can select a problem type.
- A user can choose a domain and technologies.
- A user can provide a structured description.
- A user can attach resources.
- A user can publish and edit a problem.

### Discovery

- Users can browse problems.
- Users can search and filter.
- Users can open a problem workspace.
- Users can bookmark problems.

### Participation and Discussion

- Users can join a problem.
- Multiple users can participate.
- Users can ask questions and discuss.
- Activity is recorded.

### Solutions

- Users can submit multiple independent solutions.
- A solution can contain multiple artifacts.
- Users can submit external links.
- Users can revise their solutions.
- Previous versions remain available.

### Review and Resolution

- The creator can review solutions.
- The creator can request changes.
- The creator can reject a solution.
- The creator can accept a solution.
- The accepted solution is clearly identified.
- The problem can be marked Resolved.

### Administration and Security

- Administrators can review reports.
- Access permissions are enforced.
- File uploads are validated.
- Private resources are protected.
- Important administrative actions are logged.

### Visual Quality

- Pages follow the same design system.
- Desktop and mobile layouts work.
- Loading, empty, success, and error states are implemented.
- No major page looks unfinished or disconnected from the rest of the platform.

---

# 27. Development Instructions and Working Method

The project should be implemented in a controlled sequence.

## 27.1 Build the Foundation Before the Features

Do not start by creating disconnected pages with mock buttons.

First establish:

- Application structure
- Database structure
- Authentication
- Design system
- Shared components
- Permissions
- API conventions

Then build the actual workflows.

## 27.2 Every Feature Must Be Functional

When a feature is implemented:

- Connect it to the backend.
- Persist its data.
- Validate inputs.
- Enforce permissions.
- Handle loading states.
- Handle errors.
- Test its complete workflow.

Do not consider a page complete just because it looks correct.

## 27.3 Avoid Premature Advanced Features

Do not implement:

- Payment gateways
- Escrow
- Reward calculations
- Reward distribution
- AI-based reward estimation
- Advanced fraud scoring
- Full browser-based IDE
- Arbitrary online code execution
- A large number of external integrations

These should remain future development items.

## 27.4 Work in Verifiable Milestones

For every phase:

1. Define the feature.
2. Design the user interaction.
3. Design the data model.
4. Implement the backend.
5. Implement the frontend.
6. Connect the complete workflow.
7. Test normal and failure cases.
8. Review the UI.
9. Fix issues.
10. Move to the next phase.

Do not skip foundational work just to make the website appear feature-rich early.

---

# 28. Final Product Vision

The long-term goal is to create a common technical problem-solving environment.

A person should be able to bring almost any legitimate technical challenge to the platform.

Another person, regardless of their preferred tools or technical specialization, should be able to investigate it and contribute a meaningful solution.

The platform should connect:

- People
- Problems
- Technical knowledge
- Tools
- Resources
- Solutions
- Deliverables
- Verification
- Collaboration

The most important architectural decision is to build **one universal Problem Workspace with flexible, domain-specific capabilities**.

Do not build a completely separate application for AI/ML, software, IoT, DevOps, and other disciplines.

Use one consistent system and activate the relevant capabilities according to the problem type.

**The product should make it possible to publish a problem, find the right people, work on it using appropriate tools, submit complete solutions, review different approaches, and resolve the challenge — all through one connected platform.**

---

## End of Master Product and Implementation Blueprint

**Initial implementation priority:** Build the complete core problem-solving lifecycle first. Keep advanced integrations, AI assistance, automated execution, and monetary rewards for later releases.
