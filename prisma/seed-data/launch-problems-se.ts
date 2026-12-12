/**
 * Launch content (Blueprint C4): starter problems in Software Engineering. Each one is a
 * realistic, context-heavy problem of the kind Techsoul is built for — not a quick question.
 */
import type { StarterProblem } from "./launch-problems";

export const softwareProblems: StarterProblem[] = [
  {
    key: "se-01",
    category: "bug-error",
    tech: ["next-js", "react", "typescript"],
    title: "Next.js App Router hydration mismatch only in production for dates shown in lists",
    summary: "Order lists render dates that differ between server and browser, causing hydration errors and a full client re-render in production only.",
    description: `## Context
An order history page built with the Next.js App Router renders 50 orders per page as a server component, with a small client component for relative dates ("3 hours ago").

## The problem
In production (Vercel, region \`bom1\`), about 30% of page loads log *"Text content does not match server-rendered HTML"* and React re-renders the whole list on the client, adding ~400 ms to interaction readiness. It never happens locally.

Dates come from PostgreSQL as \`timestamptz\` and are formatted with \`Intl.DateTimeFormat\` without an explicit time zone.`,
    current: "Hydration warnings on ~30% of production loads; the list re-renders on the client and INP worsens by ~400 ms.",
    expected: "No hydration warnings; dates render identically on server and client, and relative times update without a full re-render.",
    attempted: "Added suppressHydrationWarning on the date span (hides the warning but not the re-render), moved formatting to the client only (layout shift), asked ChatGPT which suggested useEffect with a mounted flag.",
    constraints: "Must keep server rendering for SEO. Users are in India, the US and Germany; dates must show in the viewer's local time zone.",
    difficulty: "INTERMEDIATE",
    effort: "HALF_DAY",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "TypeScript 5.6",
      framework: "Next.js 16 (App Router), React 19",
      runtime: "Node.js 22 on Vercel",
      errorMessages: "Warning: Text content does not match server-rendered HTML. Server: \"12 Dec, 10:04\" Client: \"12 Dec, 15:34\"",
      reproSteps: "1. Deploy to a region whose server time zone differs from yours.\n2. Open /orders in a browser set to Asia/Kolkata.\n3. Watch the console for hydration warnings and the React profiler for a full re-render.",
    },
    outcome: "A rendering approach for dates that is hydration-safe, keeps SSR, and shows each viewer's local time.",
    criteria: [
      "Zero hydration warnings across 50 production page loads from 3 time zones",
      "No full client re-render of the order list (verified with React Profiler)",
      "Dates show in the viewer's local time zone",
      "Cumulative Layout Shift for the list stays below 0.05",
    ],
  },
  {
    key: "se-02",
    category: "bug-error",
    tech: ["node-js", "express", "javascript"],
    title: "Express API heap grows 40 MB per hour until the container is OOM-killed",
    summary: "A Node.js API leaks memory steadily under production traffic and restarts every ~20 hours; heap snapshots point to closures retained by event listeners.",
    description: `## Context
An Express 4 API (~180 requests/s) runs in Kubernetes with a 1 GiB memory limit. It talks to PostgreSQL through \`pg\` and publishes events to an internal \`EventEmitter\`-based bus.

## The problem
Heap usage climbs ~40 MB/hour and the pod is OOM-killed after about 20 hours. Comparing two heap snapshots 30 minutes apart shows growth in \`(closure)\` and \`Array\` objects retained from \`EventEmitter._events\`. Node also prints *MaxListenersExceededWarning: 11 listeners added*.`,
    current: "Memory grows ~40 MB/hour; pods restart every ~20 hours with OOMKilled; MaxListenersExceededWarning in logs.",
    expected: "Memory stays flat (±50 MB) over 72 hours at production traffic, with no listener warnings.",
    attempted: "Raised the memory limit (only delays it), set emitter.setMaxListeners(50) (hides the warning), took heap snapshots but couldn't tell which route adds listeners. Copilot suggested removing all listeners on shutdown, which doesn't help a long-running process.",
    constraints: "Node.js 20 LTS, Express 4.19, cannot change the event-bus library this quarter.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "JavaScript (CommonJS)",
      framework: "Express 4.19",
      runtime: "Node.js 20.12 in Kubernetes (1 GiB limit)",
      errorMessages: "MaxListenersExceededWarning: Possible EventEmitter memory leak detected. 11 order.updated listeners added to [EventEmitter].",
      reproSteps: "1. Run the service locally with --inspect.\n2. Drive 150 req/s at PATCH /orders/:id with autocannon for 30 minutes.\n3. Compare heap snapshots at minute 5 and minute 30.",
    },
    outcome: "The root cause of the leak identified and fixed, with a way to catch similar leaks in CI.",
    criteria: [
      "Heap stays within ±50 MB over a 2-hour load test at 150 req/s",
      "No MaxListenersExceededWarning during the load test",
      "Root cause explained with the retaining path from a heap snapshot",
      "A regression test or CI check that fails if listeners accumulate",
    ],
  },
  {
    key: "se-03",
    category: "optimization",
    tech: ["postgresql", "sql"],
    title: "PostgreSQL picks the wrong index for a filtered ORDER BY … LIMIT query (4 s)",
    summary: "A paginated activity feed query takes 4 seconds because the planner walks the created_at index instead of using the tenant filter.",
    description: `## Context
Table \`events\` has 120M rows across ~3,000 tenants (very skewed: the top 10 tenants own 60% of rows). The feed query is:

\`\`\`sql
SELECT * FROM events
WHERE tenant_id = $1 AND kind = ANY($2)
ORDER BY created_at DESC
LIMIT 50;
\`\`\`

Indexes exist on \`(created_at)\`, \`(tenant_id)\` and \`(tenant_id, kind)\`.

## The problem
For small tenants the planner scans \`events_created_at_idx\` backwards and filters millions of rows, taking ~4 s. Large tenants are fast.`,
    current: "p95 of 4.1 s for small tenants; EXPLAIN shows an Index Scan Backward on created_at with Rows Removed by Filter: 8.9M.",
    expected: "p95 under 50 ms for every tenant size, without per-tenant query hints.",
    attempted: "Ran ANALYZE, raised default_statistics_target to 1000 on tenant_id, tried a CTE to force the order (worse for big tenants). Asked ChatGPT; it suggested a composite index but not which column order.",
    constraints: "PostgreSQL 16 on RDS. Writes are 2,000 rows/s, so index count and write amplification matter.",
    difficulty: "ADVANCED",
    effort: "HALF_DAY",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "SQL",
      framework: "PostgreSQL 16 (RDS db.r6g.xlarge)",
      reproSteps: "1. Load the provided schema and the 10M-row synthetic dataset.\n2. Run EXPLAIN (ANALYZE, BUFFERS) for tenant 42 (small) and tenant 7 (large).\n3. Compare plans and timings.",
    },
    outcome: "An indexing and/or query change that is fast for small and large tenants, with an explanation of the planner's choice.",
    criteria: [
      "p95 below 50 ms for small, medium and large tenants on the synthetic dataset",
      "No more than one additional index",
      "Insert throughput drops by less than 10% (pgbench on the provided script)",
      "EXPLAIN ANALYZE output included for before and after",
    ],
  },
  {
    key: "se-04",
    category: "bug-error",
    tech: ["go"],
    title: "Goroutine leak in a Go fan-out HTTP client when requests are cancelled",
    summary: "A Go aggregation service leaks thousands of goroutines per hour when upstream calls are cancelled by client timeouts.",
    description: `## Context
An aggregator calls 6 upstream services in parallel per request using goroutines and an unbuffered results channel, then returns when all respond or the request context ends.

## The problem
\`runtime.NumGoroutine()\` grows by ~4,000/hour under normal traffic. pprof goroutine profiles show most goroutines blocked on \`chan send\` inside the fan-out function. Memory grows with them.`,
    current: "Goroutine count grows ~4,000/hour; pprof shows goroutines stuck on channel sends after the handler returned.",
    expected: "Goroutine count stays stable under load, including when clients disconnect early.",
    attempted: "Added defer cancel() everywhere, set http.Client timeouts, used errgroup in a branch but results ordering broke. Claude explained the blocked-send pattern but the fix we tried still leaked under cancellation.",
    constraints: "Go 1.22. Responses must keep the original upstream order.",
    difficulty: "INTERMEDIATE",
    effort: "HALF_DAY",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "Go 1.22",
      framework: "net/http, golang.org/x/sync",
      runtime: "Linux containers, 2 vCPU",
      reproSteps: "1. Run the provided aggregator with one slow upstream (2 s).\n2. Send requests with a 300 ms client timeout using hey.\n3. Watch /debug/pprof/goroutine?debug=1.",
    },
    outcome: "A leak-free fan-out implementation that preserves ordering and honours cancellation.",
    criteria: [
      "Goroutine count returns to baseline within 5 s after a 10-minute cancellation-heavy load test",
      "Upstream results keep their original order",
      "go test -race passes on the provided tests",
      "A test using goleak (or equivalent) that fails on the old code",
    ],
  },
  {
    key: "se-05",
    category: "bug-error",
    tech: ["django", "python", "postgresql"],
    title: "Double bookings under concurrent requests in a Django seat reservation flow",
    summary: "Two users can reserve the same seat when requests arrive within milliseconds, despite a check-then-insert in a transaction.",
    description: `## Context
A Django 5 ticketing app reserves seats with:

\`\`\`python
with transaction.atomic():
    if not Reservation.objects.filter(seat=seat, event=event).exists():
        Reservation.objects.create(seat=seat, event=event, user=user)
\`\`\`

## The problem
During flash sales (~800 requests/s for one event) we get 20–40 double bookings per event. The default isolation level is READ COMMITTED.`,
    current: "20–40 duplicate reservations per flash sale; customers receive tickets for the same seat.",
    expected: "Zero double bookings at 1,000 concurrent requests while keeping p95 reservation time under 200 ms.",
    attempted: "Wrapped the block in atomic (already there), added select_for_update on the event row (serializes everything, p95 jumped to 3 s). An AI assistant suggested SERIALIZABLE isolation, which caused many retry errors we don't handle.",
    constraints: "PostgreSQL 15. Seats are released after 10 minutes if unpaid, so a reservation row isn't permanent.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "Python 3.12",
      framework: "Django 5.0, Django REST Framework",
      runtime: "Gunicorn, 8 workers",
      reproSteps: "1. Load the sample event with 500 seats.\n2. Run the provided locust file with 1,000 users targeting 50 seats.\n3. Count reservations grouped by seat with more than one row.",
    },
    outcome: "A concurrency-safe reservation design (with the expiry rule) and the code change.",
    criteria: [
      "Zero duplicate reservations across 5 runs of the locust test",
      "p95 reservation latency under 200 ms at 1,000 concurrent users",
      "Expired unpaid reservations can be re-booked",
      "Losing requests get a clear 409 response",
    ],
  },
  {
    key: "se-06",
    category: "optimization",
    tech: ["spring-boot", "java", "postgresql"],
    title: "N+1 queries from JPA lazy loading make a Spring Boot endpoint take 1.8 s",
    summary: "A REST endpoint returning 100 orders with items and customers issues ~400 SQL queries; p95 is 1.8 s.",
    description: `## Context
Spring Boot 3.2 with Spring Data JPA (Hibernate 6). \`GET /api/orders?page=0&size=100\` maps \`Order\` → \`OrderItem\` (one-to-many) → \`Product\` (many-to-one) and \`Order\` → \`Customer\`.

## The problem
Hibernate statistics show ~400 statements per request. Adding \`JOIN FETCH\` on items caused a *"HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory"* warning and memory spikes.`,
    current: "~400 queries per request and p95 of 1.8 s; join-fetch paging warning when we tried to fix it.",
    expected: "At most 4 queries per request and p95 under 150 ms, with correct paging.",
    attempted: "@EntityGraph on the repository (same paging warning), FetchType.EAGER (made other endpoints slow), and @BatchSize suggested by ChatGPT, which helped partly (120 queries).",
    constraints: "Must keep JPA entities; DTO projections are acceptable. Java 21.",
    difficulty: "INTERMEDIATE",
    effort: "HALF_DAY",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "Java 21",
      framework: "Spring Boot 3.2, Hibernate 6.4",
      runtime: "Temurin 21, PostgreSQL 15",
      errorMessages: "HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory",
      reproSteps: "1. Start the sample app with the seeded 50k orders.\n2. Enable hibernate.generate_statistics.\n3. Call GET /api/orders?page=0&size=100 and read the statement count.",
    },
    outcome: "A query strategy that returns the same JSON with a handful of queries and correct pagination.",
    criteria: [
      "At most 4 SQL statements per request (Hibernate statistics)",
      "p95 under 150 ms at 50 req/s with the seeded data",
      "Response JSON identical to the current one (contract test passes)",
      "No in-memory pagination warning",
    ],
  },
  {
    key: "se-07",
    category: "optimization",
    tech: ["react-native", "typescript", "android"],
    title: "React Native FlatList with 5,000 rows drops to 20 FPS on mid-range Android",
    summary: "Scrolling a transaction list stutters badly on Android devices like the Redmi Note 10; JS thread hits 100%.",
    description: `## Context
A finance app shows transactions in a \`FlatList\`. Each row has an avatar image, two text lines, an amount and a swipe-to-categorize gesture.

## The problem
On a Redmi Note 10 (Android 12), scrolling quickly drops to ~20 FPS and shows blank cells. The Hermes profiler shows the JS thread busy re-rendering rows; iOS is fine.`,
    current: "~20 FPS while scrolling on mid-range Android with visible blank areas; JS thread at 100%.",
    expected: "Smooth scrolling (55+ FPS UI thread, no blank cells) on the same device.",
    attempted: "React.memo on rows, getItemLayout, windowSize tuning, removeClippedSubviews. Tried FlashList but swipe gestures broke. Asked Copilot, which suggested the same props.",
    constraints: "React Native 0.74 with Hermes and the new architecture. Must keep swipe gestures.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "TypeScript",
      framework: "React Native 0.74, react-native-gesture-handler 2",
      runtime: "Android 12, Hermes",
      reproSteps: "1. Run the sample app in release mode on a mid-range Android device.\n2. Open Transactions (5,000 seeded rows).\n3. Fling-scroll for 10 seconds with the performance monitor on.",
    },
    outcome: "A list implementation that scrolls smoothly on mid-range Android while keeping swipe actions.",
    criteria: [
      "Average UI thread at 55+ FPS during a 10-second fling (performance monitor recording)",
      "No blank cells visible in a screen recording",
      "Swipe-to-categorize still works on every row",
      "Memory stays under 300 MB while scrolling all 5,000 rows",
    ],
  },
  {
    key: "se-08",
    category: "architecture-design",
    tech: ["redis", "node-js", "postgresql"],
    title: "Cache stampede on hot keys sends PostgreSQL CPU to 100% every few minutes",
    summary: "When popular cache entries expire, hundreds of requests recompute them at once and overload the database.",
    description: `## Context
A news site caches rendered article data in Redis with a 300-second TTL. Peak traffic is 5,000 req/s, with the top 20 articles receiving 70% of reads.

## The problem
Every few minutes, PostgreSQL CPU spikes to 100% for 5–10 seconds and p99 latency jumps from 40 ms to 3 s. Logs show hundreds of identical queries for the same article within one second — right after its key expires.`,
    current: "Periodic DB CPU spikes and p99 of 3 s whenever hot keys expire.",
    expected: "No load spikes on expiry; p99 under 100 ms at peak traffic.",
    attempted: "Randomized TTL jitter (helped a bit), increased TTL (stale content complaints). ChatGPT suggested a distributed lock but we're worried about lock timeouts when Postgres is slow.",
    constraints: "6 Node.js instances, Redis 7 single primary. Editors need updates visible within 60 seconds.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "EXPLANATION",
    template: {
      language: "TypeScript (Node.js 20)",
      framework: "Fastify 4, ioredis",
      runtime: "Kubernetes, 6 replicas",
      reproSteps: "1. Start the provided docker-compose (app, Redis, Postgres).\n2. Run the k6 script that hammers 20 hot articles.\n3. Watch Postgres CPU when keys expire.",
    },
    outcome: "A recommended caching design for hot keys with trade-offs explained, ideally with a reference implementation.",
    criteria: [
      "Explains at least two approaches (e.g. request coalescing, early refresh) and when each fits",
      "Recommended design keeps p99 under 100 ms in the k6 scenario",
      "Editor updates visible within 60 seconds",
      "Behaviour when Redis or Postgres is slow is described",
    ],
  },
  {
    key: "se-09",
    category: "bug-error",
    tech: ["apache-kafka", "java"],
    title: "Kafka consumer group rebalances repeatedly and reprocesses thousands of messages",
    summary: "A payment-event consumer enters rebalance storms during traffic peaks and processes the same events twice.",
    description: `## Context
A Java consumer group (12 instances, 24 partitions) processes payment events, calls an external fraud API (p95 800 ms) and writes to PostgreSQL. Offsets are committed automatically.

## The problem
At peak, logs show *"Member … sending LeaveGroup request … poll timeout has expired"* followed by rebalances every 1–2 minutes. After each rebalance ~3,000 messages are processed again, creating duplicate ledger entries.`,
    current: "Rebalances every 1–2 minutes at peak; duplicate ledger entries after each one.",
    expected: "No rebalance storms at peak traffic and exactly-once effects on the ledger.",
    attempted: "Raised max.poll.interval.ms to 10 minutes (rebalances got rarer but much longer), lowered max.poll.records to 50. Read about cooperative-sticky assignment but haven't tried it safely.",
    constraints: "Kafka 3.6 (MSK). The fraud API can't be made faster. Ledger is in PostgreSQL 15.",
    difficulty: "EXPERT",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "Java 21",
      framework: "Apache Kafka clients 3.6, Spring Kafka 3.1",
      runtime: "AWS MSK, ECS",
      errorMessages: "consumer poll timeout has expired. This means the time between subsequent calls to poll() was longer than the configured max.poll.interval.ms",
      reproSteps: "1. Start the docker-compose with Kafka and the fraud-API stub (800 ms).\n2. Produce 50k events with the provided producer.\n3. Kill one consumer mid-run and count duplicate ledger rows.",
    },
    outcome: "A consumer design and configuration with no rebalance storms and no duplicate ledger effects.",
    criteria: [
      "No rebalances during a 30-minute run at 2x peak rate (except planned restarts)",
      "Zero duplicate ledger rows after killing a consumer mid-run",
      "Throughput at least 400 events/s with the 800 ms fraud stub",
      "Configuration changes and their reasons documented",
    ],
  },
  {
    key: "se-10",
    category: "bug-error",
    tech: ["rust"],
    title: "Tokio service has 2-second latency spikes caused by blocking work on async threads",
    summary: "A Rust HTTP service on Tokio shows periodic multi-second stalls; tokio-console shows tasks that never yield.",
    description: `## Context
An Axum service resizes images and signs URLs. It runs on the multi-threaded Tokio runtime with 4 worker threads.

## The problem
p50 is 8 ms but p99 is 2.1 s. \`tokio-console\` shows some tasks busy for >1 s without yielding, and during those periods unrelated requests stall. The image resizing uses the \`image\` crate synchronously inside an async handler.`,
    current: "p99 of 2.1 s with periodic stalls affecting all endpoints.",
    expected: "p99 under 60 ms for non-image endpoints, and image endpoints isolated from the rest.",
    attempted: "Increased worker threads to 16 (better but still spikes), wrapped one call in spawn_blocking (helped, but we're not sure what else blocks). Claude explained cooperative scheduling but we need a systematic fix.",
    constraints: "Rust 1.79, Tokio 1.38, Axum 0.7. Single 4-vCPU instance.",
    difficulty: "ADVANCED",
    effort: "HALF_DAY",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "Rust 1.79",
      framework: "Tokio 1.38, Axum 0.7",
      runtime: "Linux, 4 vCPU",
      reproSteps: "1. Run the provided service.\n2. Load test /health at 500 req/s and /resize at 20 req/s concurrently with oha.\n3. Compare /health p99 with and without the /resize load.",
    },
    outcome: "Blocking work identified and isolated, with a way to detect it in future.",
    criteria: [
      "/health p99 under 60 ms while /resize runs at 20 req/s",
      "All CPU-heavy or blocking calls identified and explained",
      "/resize throughput does not drop more than 10%",
      "A lint, test or runtime check that flags blocking in async code",
    ],
  },
  {
    key: "se-11",
    category: "bug-error",
    tech: ["fastapi", "python", "postgresql"],
    title: "FastAPI background tasks fail intermittently with “Session is closed” errors",
    summary: "About 2% of background jobs fail because they reuse the request's SQLAlchemy session after the response is sent.",
    description: `## Context
FastAPI 0.111 with SQLAlchemy 2 (async) and \`asyncpg\`. Endpoints get a session from a \`yield\` dependency. Some endpoints schedule \`BackgroundTasks\` that send emails and update an audit table.

## The problem
About 2% of background tasks raise \`sqlalchemy.exc.InvalidRequestError: Session is closed\` or *"another operation is in progress"*. Failures increase under load.`,
    current: "~2% of background tasks fail with closed-session or concurrent-operation errors.",
    expected: "Zero session errors at 300 req/s, with background work committed reliably.",
    attempted: "Passing the session object to the task (causes the error), using a global session (worse), and Copilot's suggestion of expire_on_commit=False (no effect).",
    constraints: "Can't introduce Celery yet; must stay with FastAPI background tasks for now.",
    difficulty: "INTERMEDIATE",
    effort: "UNDER_2_HOURS",
    help: "EXPLANATION",
    template: {
      language: "Python 3.12",
      framework: "FastAPI 0.111, SQLAlchemy 2.0 (async), asyncpg",
      runtime: "Uvicorn, 4 workers",
      errorMessages: "sqlalchemy.exc.InvalidRequestError: This session is closed / asyncpg.exceptions._base.InterfaceError: cannot perform operation: another operation is in progress",
      reproSteps: "1. Run the sample app.\n2. Send 300 req/s to POST /signup for 2 minutes with locust.\n3. Count failed background tasks in the logs.",
    },
    outcome: "An explanation of the session lifecycle problem and the correct pattern for background work.",
    criteria: [
      "Root cause explained in terms of the dependency's yield lifecycle",
      "Zero session errors in a 2-minute run at 300 req/s",
      "All background audit rows are committed (count matches requests)",
    ],
  },
  {
    key: "se-12",
    category: "optimization",
    tech: ["typescript", "node-js", "github-actions"],
    title: "TypeScript monorepo CI takes 22 minutes; need fast, correct incremental builds",
    summary: "A 40-package pnpm monorepo rebuilds and retests everything on every pull request, making CI the team's bottleneck.",
    description: `## Context
pnpm workspace with 40 packages (shared UI, 6 apps, libraries). CI on GitHub Actions runs \`tsc -b\`, ESLint and Vitest for all packages on every PR.

## The problem
CI takes ~22 minutes; developers batch changes to avoid waiting. Most PRs touch 1–3 packages. Caching \`node_modules\` helped only slightly.`,
    current: "22 minutes per PR on average, regardless of the size of the change.",
    expected: "Under 6 minutes for typical PRs touching 1–3 packages, with no missed failures.",
    attempted: "Cached the pnpm store, split jobs by app (duplicated work), tried Turborepo locally but remote caching setup was unclear. ChatGPT gave a generic matrix setup.",
    constraints: "GitHub-hosted runners only. No paid remote-cache service for now (self-hosted cache is fine).",
    difficulty: "INTERMEDIATE",
    effort: "ONE_TO_THREE_DAYS",
    help: "COMPLETE_IMPLEMENTATION",
    template: {
      language: "TypeScript 5.5",
      framework: "pnpm 9 workspaces, Vitest, ESLint 9",
      runtime: "GitHub Actions ubuntu-latest",
      reproSteps: "1. Fork the anonymized monorepo snapshot.\n2. Open a PR changing one leaf package.\n3. Measure total CI time.",
    },
    outcome: "A CI setup that only builds and tests what changed (plus dependents), with correct caching.",
    criteria: [
      "Typical PR (1–3 packages) completes in under 6 minutes",
      "Changing a shared package still runs all dependent tests",
      "A deliberately broken test in a dependent package fails CI",
      "Full main-branch build still runs every package",
    ],
  },
  {
    key: "se-13",
    category: "bug-error",
    tech: ["typescript", "javascript", "node-js"],
    title: "3% of Jest test runs fail randomly because of fake timers and shared module state",
    summary: "A 2,400-test suite fails intermittently in CI; failures move between files and disappear on retry.",
    description: `## Context
Jest 29 with ts-jest, 2,400 tests, run in parallel with 4 workers. Some tests use \`jest.useFakeTimers()\`; several modules cache configuration at import time.

## The problem
About 3% of CI runs fail with timeouts or assertions about dates. Failing tests change between runs and pass when run alone. Retries hide it but cost time and trust.`,
    current: "~3% of CI runs fail with non-reproducible timeouts and date assertions.",
    expected: "Zero flaky failures across 200 consecutive CI runs.",
    attempted: "Added --runInBand (slow, still flaky once), increased timeouts, jest.resetModules in some files. Copilot suggested afterEach(jest.useRealTimers), which didn't fix all of them.",
    constraints: "Must keep parallel workers. Migrating to Vitest is not possible this quarter.",
    difficulty: "INTERMEDIATE",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "TypeScript 5.4",
      framework: "Jest 29, ts-jest",
      runtime: "Node.js 20 on GitHub Actions",
      reproSteps: "1. Run the provided script that executes the suite 100 times with a fixed seed.\n2. Collect failing test names.\n3. Re-run a failing file alone (passes).",
    },
    outcome: "Root causes of the flakiness fixed and guardrails added so it doesn't come back.",
    criteria: [
      "Zero failures in 200 consecutive full-suite runs (script output attached)",
      "Each root cause category explained with an example test",
      "Suite time does not increase by more than 15%",
      "A lint rule or setup check preventing timer leakage between tests",
    ],
  },
  {
    key: "se-14",
    category: "architecture-design",
    tech: ["postgresql", "node-js"],
    title: "Row-level security for a multi-tenant SaaS behind PgBouncer in transaction mode",
    summary: "We want PostgreSQL RLS for tenant isolation, but session variables leak between tenants with PgBouncer transaction pooling.",
    description: `## Context
A B2B SaaS (900 tenants, one shared schema) currently filters by \`tenant_id\` in application code. After a near-miss bug we want PostgreSQL row-level security as a second line of defence.

## The problem
RLS policies read \`current_setting('app.tenant_id')\`. With PgBouncer in **transaction** mode, \`SET\` persists on the server connection and can leak into another tenant's transaction. \`SET LOCAL\` requires every query to run inside a transaction, which our ORM doesn't guarantee.`,
    current: "Can't safely enable RLS; a load test showed rows from another tenant when SET was used.",
    expected: "Tenant isolation enforced by the database, safe with transaction pooling, without large latency cost.",
    attempted: "SET LOCAL inside explicit transactions (works but ORM queries outside transactions bypass it), one connection pool per tenant (too many connections). Asked ChatGPT; it didn't address the pooling leak.",
    constraints: "PostgreSQL 16, PgBouncer 1.22 in transaction mode, Prisma ORM. p95 overhead must stay under 5 ms.",
    difficulty: "EXPERT",
    effort: "ONE_TO_THREE_DAYS",
    help: "EXPLANATION",
    template: {
      language: "TypeScript, SQL",
      framework: "Prisma 6, PostgreSQL 16, PgBouncer 1.22",
      runtime: "Node.js 22",
      reproSteps: "1. Start the provided docker-compose with PgBouncer in transaction mode.\n2. Run the two-tenant concurrent test script.\n3. Check for cross-tenant rows in the output.",
    },
    outcome: "A recommended RLS design that is safe with transaction pooling, with its trade-offs.",
    criteria: [
      "Design proven safe by the two-tenant concurrent test (zero cross-tenant rows over 100k queries)",
      "Explains how queries outside explicit transactions are handled",
      "Measured p95 overhead under 5 ms",
      "Migration path from application-level filtering described",
    ],
  },
  {
    key: "se-15",
    category: "architecture-design",
    tech: ["node-js", "postgresql", "redis"],
    title: "Design a reliable outbound webhook system: retries, ordering and idempotency",
    summary: "Customers miss or receive duplicate webhooks during our deploys and their outages; we need a robust delivery design.",
    description: `## Context
Our API sends ~2M webhooks/day to ~4,000 customer endpoints. Today a request handler posts directly to the customer URL and retries 3 times in-process.

## The problem
During our deploys, in-flight webhooks are lost. When a customer endpoint is down for an hour, retries hammer it and then give up. Some customers require per-resource ordering (e.g. \`order.created\` before \`order.paid\`).`,
    current: "Lost webhooks during deploys, retry storms against failing endpoints, occasional out-of-order events.",
    expected: "At-least-once delivery with idempotency keys, per-resource ordering, backoff, and customer-visible delivery logs.",
    attempted: "Read Stripe and GitHub webhook docs; prototyped a Redis list queue (lost messages on Redis restart). Claude outlined an outbox pattern but we need sizing and failure-mode details.",
    constraints: "PostgreSQL 16 and Redis 7 are available; no managed queue budget this year. Must handle 10x growth.",
    difficulty: "EXPERT",
    effort: "WEEK_PLUS",
    help: "EXPLANATION",
    template: {
      language: "TypeScript (Node.js 22)",
      framework: "Fastify, PostgreSQL 16, Redis 7",
      runtime: "Kubernetes",
      reproSteps: "1. Review the current sender module (provided).\n2. Run the chaos script that restarts the sender during load.\n3. Count lost and duplicate deliveries.",
    },
    outcome: "An architecture with data model, delivery flow, failure modes and capacity estimates.",
    criteria: [
      "Data model and delivery flow diagram covering outbox, dispatcher and retries",
      "Guarantees zero lost webhooks across sender restarts (argued and, ideally, shown with the chaos script)",
      "Per-resource ordering explained, including what happens when one event keeps failing",
      "Retry/backoff and circuit-breaking policy per endpoint",
      "Capacity estimate for 20M deliveries/day",
    ],
  },
  {
    key: "se-16",
    category: "bug-error",
    tech: ["swift", "ios"],
    title: "iOS app crashes when a background URLSession download finishes after relaunch",
    summary: "Large offline-pack downloads crash the app on completion when iOS relaunched it in the background.",
    description: `## Context
A travel app downloads offline map packs (200–800 MB) with a background \`URLSession\`. Completion moves the file and updates Core Data.

## The problem
If the app was terminated during the download, iOS relaunches it in the background on completion. About 15% of those relaunches crash with *EXC_BAD_ACCESS* in the session delegate, and the pack is lost.`,
    current: "~15% of background-relaunch completions crash; packs must be downloaded again.",
    expected: "Background completions handled reliably after relaunch, with the pack saved and the UI updated next launch.",
    attempted: "Recreating the session in application(_:handleEventsForBackgroundURLSession:completionHandler:), moving the file on the main queue. Copilot suggested storing the completion handler globally, which we do.",
    constraints: "iOS 16+, Swift 5.10, Core Data persistence.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "Swift 5.10",
      framework: "UIKit, URLSession, Core Data",
      runtime: "iOS 16–18, iPhone 12 and newer",
      errorMessages: "EXC_BAD_ACCESS (SIGSEGV) in -[DownloadManager urlSession:downloadTask:didFinishDownloadingToURL:]",
      reproSteps: "1. Start a pack download in the sample app.\n2. Terminate the app from Xcode (simulating system termination).\n3. Wait for completion and inspect crash logs.",
    },
    outcome: "A correct background download implementation that survives relaunch.",
    criteria: [
      "20 consecutive terminate-and-complete cycles without a crash on a physical device",
      "The downloaded file is moved before the delegate returns and survives relaunch",
      "Core Data writes happen on the correct context without threading violations (-com.apple.CoreData.ConcurrencyDebug 1 clean)",
    ],
  },
  {
    key: "se-17",
    category: "optimization",
    tech: ["kotlin", "android"],
    title: "Android app cold start takes 4.2 s and triggers ANRs on low-end devices",
    summary: "Cold start on a Samsung A12 takes 4.2 s; Play Console shows ANRs caused by disk I/O on the main thread at startup.",
    description: `## Context
A Kotlin app initializes analytics, crash reporting, a Room database, remote config and a dependency-injection graph in \`Application.onCreate\`.

## The problem
Cold start (time to first frame) is 4.2 s on a Samsung A12 and 1.4 s on a Pixel 7. Play Console reports a 0.9% user-perceived ANR rate, mostly \`SharedPreferences\` and Room access on the main thread during startup.`,
    current: "4.2 s cold start on low-end devices and a 0.9% ANR rate (above Play's bad-behaviour threshold).",
    expected: "Cold start under 1.8 s on the Samsung A12 and ANR rate below 0.47%.",
    attempted: "App Startup library for 2 SDKs, lazy injection for some services. Baseline profiles generated but not verified. Asked an AI assistant, which listed generic tips.",
    constraints: "minSdk 26, Kotlin 2.0, Hilt. Analytics must initialize before the first screen view event.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "Kotlin 2.0",
      framework: "Jetpack Compose, Hilt, Room",
      runtime: "Android 11–14",
      reproSteps: "1. Install the release build on a low-end device.\n2. Run the provided Macrobenchmark startup test 10 times.\n3. Enable StrictMode to see main-thread I/O.",
    },
    outcome: "A faster, ANR-free startup path with measurements.",
    criteria: [
      "Median cold start under 1.8 s on a low-end device (Macrobenchmark, 10 iterations)",
      "No StrictMode disk-read or disk-write violations on the main thread during startup",
      "Analytics still records the first screen view",
      "Before/after Perfetto traces attached",
    ],
  },
  {
    key: "se-18",
    category: "development-feature",
    tech: ["elasticsearch", "python"],
    title: "Product search ranks poorly for SKU codes, typos and Indian-English spellings",
    summary: "Searching an electronics catalogue fails for partial SKUs (“RTX4060”), typos and local spellings; zero-result rate is 18%.",
    description: `## Context
An electronics store with 220k products uses Elasticsearch 8 with the standard analyzer on title and description.

## The problem
- Partial or spaced SKUs fail: *RTX4060* vs *RTX 4060*, *SM-A546E* vs *a546*.
- Typos return nothing (*samsnug*).
- Local spellings and synonyms miss (*mobile* vs *phone*, *fridge* vs *refrigerator*).

The zero-result rate is 18% and search conversion is half of category browsing.`,
    current: "18% of searches return zero results; relevant products rank below accessories.",
    expected: "Zero-result rate under 5% and main products ranked above accessories for model-number queries.",
    attempted: "Added fuzziness AUTO to a multi_match (accessories flooded the top), a small synonym list. ChatGPT suggested n-grams on everything, which tripled the index size.",
    constraints: "Elasticsearch 8.13, single 3-node cluster. Index size may grow at most 2x. p95 under 120 ms.",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "Python 3.11 (indexer), Elasticsearch DSL",
      framework: "Elasticsearch 8.13",
      runtime: "3-node cluster, 8 GB heap each",
      reproSteps: "1. Index the provided 220k-product sample.\n2. Run the 500-query evaluation set with expected product IDs.\n3. Report NDCG@10 and zero-result rate.",
    },
    outcome: "Mappings, analyzers and query templates that improve relevance on the evaluation set.",
    criteria: [
      "Zero-result rate under 5% on the 500-query evaluation set",
      "NDCG@10 improves by at least 0.15 over the current baseline",
      "p95 query latency under 120 ms",
      "Index size grows by no more than 2x",
    ],
  },
  {
    key: "se-19",
    category: "development-feature",
    tech: ["python"],
    title: "Async Python client keeps hitting 429s; need a rate limiter that honours Retry-After",
    summary: "An asyncio integration syncing 2M records/day gets throttled constantly and takes 9 hours instead of 2.",
    description: `## Context
An \`aiohttp\` client syncs records from a partner API limited to 50 requests/s per key and 5,000/minute, with burst rules. We use 3 API keys and 64 concurrent tasks.

## The problem
We receive thousands of 429 responses per hour, retries pile up, and the job takes ~9 hours. Retry-After headers (seconds or HTTP dates) are ignored by our current fixed-delay retry.`,
    current: "Thousands of 429s per hour and a 9-hour sync.",
    expected: "Fewer than 0.5% of requests throttled and the sync finishing in about 2 hours.",
    attempted: "asyncio.Semaphore(50) per key (still bursty), the tenacity library with exponential backoff (ignores Retry-After). Claude wrote a token bucket that didn't share state between keys correctly.",
    constraints: "Python 3.12, single process. Must respect both per-second and per-minute limits.",
    difficulty: "INTERMEDIATE",
    effort: "HALF_DAY",
    help: "COMPLETE_IMPLEMENTATION",
    template: {
      language: "Python 3.12",
      framework: "asyncio, aiohttp 3.9",
      runtime: "Linux VM, 2 vCPU",
      reproSteps: "1. Start the provided mock partner API that enforces both limits and sends Retry-After.\n2. Run the sync for 100k records.\n3. Measure duration and 429 count.",
    },
    outcome: "A reusable async rate limiter integrated into the client, with tests.",
    criteria: [
      "Fewer than 0.5% of requests receive 429 against the mock API",
      "100k-record sync against the mock finishes within 10% of the theoretical minimum time",
      "Retry-After in both seconds and HTTP-date formats is honoured (unit tests)",
      "Limits apply per API key, with 3 keys used in parallel",
    ],
  },
  {
    key: "se-20",
    category: "bug-error",
    tech: ["cplusplus"],
    title: "C++ service crashes only in release builds (-O2), never in debug",
    summary: "A trading-data parser segfaults with optimizations enabled; sanitizers in debug find nothing.",
    description: `## Context
A C++17 binary parses a binary market-data feed into structs using \`reinterpret_cast\` over a byte buffer, then aggregates prices.

## The problem
Release builds (GCC 13, -O2) crash about once per hour with SIGSEGV or produce impossible prices. Debug builds and \`-O0\` never fail. AddressSanitizer in debug is clean.`,
    current: "Release build crashes about hourly or emits impossible values; debug is stable.",
    expected: "Release build stable for 24 hours on replayed traffic with identical output to debug.",
    attempted: "Valgrind (too slow to reach the crash), -fno-strict-aliasing (crash disappears, but we want a real fix and the flag costs 8% throughput). Asked ChatGPT about undefined behaviour; it listed causes but not ours.",
    constraints: "C++17, GCC 13. Throughput must stay within 3% of the current -O2 build.",
    difficulty: "EXPERT",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "C++17",
      framework: "GCC 13.2, CMake",
      runtime: "Linux x86-64",
      errorMessages: "Program received signal SIGSEGV, Segmentation fault. in aggregate_level(...) at book.cpp:212",
      reproSteps: "1. Build with -O2 and run the replay tool against the provided 2-hour capture.\n2. Build with -O0 and compare outputs.\n3. Note the first diverging record.",
    },
    outcome: "The undefined behaviour identified and removed without losing performance.",
    criteria: [
      "The specific undefined behaviour identified and explained",
      "-O2 build replays the 2-hour capture with output identical to -O0",
      "UBSan and ASan clean on the replay",
      "Throughput within 3% of the current -O2 build",
    ],
  },
  {
    key: "se-21",
    category: "bug-error",
    tech: ["nginx", "node-js"],
    title: "WebSocket connections drop after exactly 60 seconds behind Nginx and a load balancer",
    summary: "A live-collaboration app loses WebSocket connections every 60 s in production, though it works locally.",
    description: `## Context
Browser → AWS ALB → Nginx (reverse proxy) → Node.js WebSocket server (\`ws\` library). Clients collaborate on documents.

## The problem
Connections that are idle for 60 s close with code 1006 and reconnect, losing cursor state. Active connections survive. Locally (no ALB/Nginx) connections last for hours.`,
    current: "Idle WebSockets close with 1006 after 60 s in production.",
    expected: "Connections stay open for at least 2 hours when idle, and dead clients are still detected.",
    attempted: "Set proxy_read_timeout 3600s in Nginx (some improvement on one environment only), added Upgrade/Connection headers. Copilot suggested increasing the ALB idle timeout, which we can't do for this listener.",
    constraints: "ALB idle timeout fixed at 60 s by policy. Node.js 20, ws 8.",
    difficulty: "INTERMEDIATE",
    effort: "UNDER_2_HOURS",
    help: "EXPLANATION",
    template: {
      language: "TypeScript (Node.js 20)",
      framework: "ws 8, Nginx 1.25",
      runtime: "AWS ALB → Nginx → Node.js",
      errorMessages: "WebSocket connection closed: code 1006 (abnormal closure)",
      reproSteps: "1. Open the app in production.\n2. Stay idle for 61 seconds with DevTools open.\n3. Observe the close event and reconnect.",
    },
    outcome: "An explanation of which hop closes the connection and a configuration that keeps idle connections alive.",
    criteria: [
      "Identifies which hop closes the connection and why",
      "Idle connection survives 2 hours in a test behind the same chain",
      "Dead clients are still detected within 90 seconds",
    ],
  },
  {
    key: "se-22",
    category: "bug-error",
    tech: ["oauth-2-0", "react", "typescript"],
    title: "Refresh token rotation logs users out when the app is open in several tabs",
    summary: "With rotating refresh tokens, two tabs refresh at once, one uses a revoked token, and the whole session is invalidated.",
    description: `## Context
A React SPA uses an identity provider with refresh token rotation and reuse detection. Tokens are kept in memory and the refresh token in an HttpOnly cookie via a small backend-for-frontend.

## The problem
Users with 2+ tabs are logged out several times a day. Logs show two refresh calls within ~50 ms; the second presents an already-rotated token, the provider detects reuse and revokes the token family.`,
    current: "Users with multiple tabs are logged out several times a day.",
    expected: "No forced logouts with up to 10 tabs, while keeping rotation and reuse detection on.",
    attempted: "A localStorage lock (race conditions remained), refreshing only in the focused tab (background tabs then fail requests). ChatGPT suggested disabling rotation, which security won't accept.",
    constraints: "Rotation and reuse detection must stay enabled. Must work in Chrome, Firefox and Safari.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "TypeScript 5",
      framework: "React 18, a Node.js backend-for-frontend",
      runtime: "Browsers: Chrome, Firefox, Safari",
      reproSteps: "1. Log in and open the app in 4 tabs.\n2. Set access token lifetime to 30 seconds.\n3. Leave the tabs open for 10 minutes and count forced logouts.",
    },
    outcome: "A token refresh coordination design and implementation that works across tabs.",
    criteria: [
      "Zero forced logouts with 10 tabs over 60 minutes at a 30-second token lifetime",
      "Only one refresh request per rotation across all tabs (network log)",
      "Works in Chrome, Firefox and Safari",
      "Reuse detection still revokes a genuinely stolen token (test described)",
    ],
  },
  {
    key: "se-23",
    category: "optimization",
    tech: ["vue", "typescript"],
    title: "Vue 3 form with 400 fields lags 300 ms per keystroke",
    summary: "A large insurance-claim form becomes unusable as fields are added; deep watchers and validation re-run on every input.",
    description: `## Context
A Vue 3 (Composition API) form with ~400 fields in nested sections, validated with a schema library on every change and autosaved with a deep watcher.

## The problem
Typing lags ~300 ms per keystroke on a mid-range laptop. The Vue devtools performance tab shows the whole form re-rendering and validation running for all fields on each input.`,
    current: "~300 ms input lag per keystroke; long tasks over 250 ms in the performance profile.",
    expected: "Input latency under 50 ms per keystroke and no long tasks while typing.",
    attempted: "Debounced the autosave, shallowRef for the model (broke validation), v-memo in a few sections. An AI assistant suggested splitting into components, which we partly did without gains.",
    constraints: "Vue 3.4, Pinia, the existing validation schema must be reused.",
    difficulty: "INTERMEDIATE",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "TypeScript 5",
      framework: "Vue 3.4, Pinia 2, Vite 5",
      runtime: "Chrome on Windows laptops (i5, 8 GB)",
      reproSteps: "1. Run the sample app and open the claim form with all sections expanded.\n2. Type in field 350 while recording a Chrome performance profile.\n3. Measure input-to-paint latency.",
    },
    outcome: "A form architecture with field-level reactivity and validation that stays fast at 400 fields.",
    criteria: [
      "Input-to-paint latency under 50 ms at the 95th percentile (performance profile)",
      "No long tasks over 50 ms while typing",
      "Validation messages appear for the edited field within 100 ms",
      "Autosave still captures every change",
    ],
  },
  {
    key: "se-24",
    category: "optimization",
    tech: ["mongodb", "node-js"],
    title: "MongoDB aggregation for hourly analytics takes 12 seconds on 90M documents",
    summary: "A dashboard aggregation grouping events by hour and campaign times out; we need it under 500 ms.",
    description: `## Context
A \`events\` collection (90M documents, 1.2M/day) stores clicks with \`campaignId\`, \`ts\`, \`country\`, \`device\`. The dashboard groups the last 30 days by hour and campaign for one advertiser.

## The problem
The \`$match\` → \`$group\` pipeline takes ~12 s and sometimes exceeds the 30 s timeout. \`explain\` shows an index scan on \`ts\` followed by a large FETCH.`,
    current: "~12 s per dashboard load; frequent timeouts at month end.",
    expected: "Under 500 ms for any advertiser over 30 days, with data at most 5 minutes old.",
    attempted: "Compound index on (advertiserId, ts), allowDiskUse, time-series collection trial (writes broke in our driver version). Claude suggested pre-aggregation but not how to keep it correct.",
    constraints: "MongoDB 7 Atlas M40. Can't move the data to another database this year.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "JavaScript / MongoDB aggregation",
      framework: "MongoDB 7.0 (Atlas M40), Node.js driver 6",
      reproSteps: "1. Restore the 20M-document sample.\n2. Run the dashboard pipeline for advertiser 1042 over 30 days with explain('executionStats').\n3. Record execution time.",
    },
    outcome: "A schema/indexing or pre-aggregation approach meeting the latency target with fresh data.",
    criteria: [
      "Dashboard query under 500 ms for the largest advertiser in the sample",
      "Results identical to the current pipeline (comparison script)",
      "Data freshness of 5 minutes or better",
      "Write throughput impact measured and under 15%",
    ],
  },
  {
    key: "se-25",
    category: "architecture-design",
    tech: ["postgresql", "apache-kafka", "java"],
    title: "Event-sourced projections take 14 hours to rebuild; need a faster replay strategy",
    summary: "Adding a new read model requires replaying 1.1 billion events, which blocks releases for a day.",
    description: `## Context
An event-sourced order system stores 1.1B events in PostgreSQL and publishes them to Kafka. Projections (read models) are rebuilt by replaying all events in order through one consumer.

## The problem
A full rebuild takes ~14 hours. New features that need a new projection wait a day, and a buggy projection means another 14 hours.`,
    current: "~14-hour full replay; single-threaded, strictly ordered.",
    expected: "A new projection built in under 90 minutes without breaking per-aggregate ordering.",
    attempted: "Batching inserts (2x faster), more partitions (order broke for cross-aggregate projections). Read about snapshots, but unsure how they apply to new projections. ChatGPT gave a generic CQRS overview.",
    constraints: "Per-aggregate ordering is required; a few projections join across aggregates by customer.",
    difficulty: "EXPERT",
    effort: "WEEK_PLUS",
    help: "EXPLANATION",
    template: {
      language: "Java 21, SQL",
      framework: "PostgreSQL 16, Kafka 3.7",
      runtime: "Kubernetes",
      reproSteps: "1. Load the 50M-event sample.\n2. Run the reference projection builder.\n3. Measure rebuild time and ordering violations.",
    },
    outcome: "A replay architecture with partitioning, checkpointing and cutover described and justified.",
    criteria: [
      "Strategy that parallelizes replay while preserving per-aggregate order",
      "Explains handling of cross-aggregate (per-customer) projections",
      "Projected rebuild time for 1.1B events under 90 minutes, with the calculation",
      "Zero-downtime cutover from the old to the new projection",
    ],
  },
  {
    key: "se-26",
    category: "data-database",
    tech: ["django", "postgresql", "python"],
    title: "Add a NOT NULL column with a default to a 300M-row table without downtime",
    summary: "A Django migration on our largest table locks writes for 40 minutes in staging; we need a zero-downtime path.",
    description: `## Context
Table \`ledger_entries\` has 300M rows and receives ~1,500 writes/s. We need a new \`currency\` column, NOT NULL, defaulting to \`'INR'\` for old rows, plus an index.

## The problem
The generated Django migration holds an ACCESS EXCLUSIVE lock for ~40 minutes in staging. We also need to backfill a computed value for 30% of rows from another table.`,
    current: "The migration blocks writes for ~40 minutes in staging.",
    expected: "The change applied in production with no write blocking over 1 second.",
    attempted: "Ran the migration in a maintenance window in staging (too long), split into two migrations (still long due to the backfill in one transaction). ChatGPT suggested a default with NOT NULL, which is fast for constants but our backfill isn't constant.",
    constraints: "PostgreSQL 15, Django 4.2, CI applies migrations automatically on deploy.",
    difficulty: "ADVANCED",
    effort: "HALF_DAY",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "Python 3.11, SQL",
      framework: "Django 4.2, PostgreSQL 15",
      reproSteps: "1. Restore the 30M-row staging sample.\n2. Run the provided migration while the write-load script runs.\n3. Measure lock wait times in pg_stat_activity.",
    },
    outcome: "A sequence of migrations and a backfill procedure that never blocks writes for more than 1 second.",
    criteria: [
      "No write blocked longer than 1 second during the full procedure (lock monitoring output)",
      "All rows have a correct currency value at the end (verification query)",
      "Works with Django's automatic migrate on deploy",
      "Rollback path documented",
    ],
  },
  {
    key: "se-27",
    category: "bug-error",
    tech: ["flutter"],
    title: "Flutter image feed uses 900 MB of memory and crashes on 3 GB Android phones",
    summary: "An Instagram-style feed with high-resolution images is killed by the OS after a few minutes of scrolling.",
    description: `## Context
A Flutter 3.22 app shows a vertical feed of 4K product photos with \`CachedNetworkImage\`, plus thumbnails in horizontal carousels.

## The problem
On 3 GB RAM Android phones, memory climbs to ~900 MB after 2–3 minutes of scrolling and the app is killed. DevTools shows the image cache holding decoded 4K bitmaps.`,
    current: "Memory reaches ~900 MB and the OS kills the app on 3 GB devices.",
    expected: "Memory stays under 350 MB during 10 minutes of continuous scrolling.",
    attempted: "Lowered imageCache.maximumSize, used memCacheWidth on some images. An AI assistant suggested precacheImage, which increased memory.",
    constraints: "Source images can't be resized server-side this quarter. Flutter 3.22, Impeller enabled.",
    difficulty: "INTERMEDIATE",
    effort: "HALF_DAY",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "Dart 3.4",
      framework: "Flutter 3.22, cached_network_image 3",
      runtime: "Android 11–13, 3 GB RAM devices",
      reproSteps: "1. Run the sample in profile mode on a 3 GB device.\n2. Scroll the feed continuously for 10 minutes.\n3. Record memory in Flutter DevTools.",
    },
    outcome: "Image loading and caching that keep memory bounded on low-RAM devices without visible quality loss.",
    criteria: [
      "Memory stays under 350 MB during a 10-minute scroll on a 3 GB device",
      "No visible blurriness on a 1080p screen (side-by-side screenshots)",
      "Scrolling stays at 55+ FPS",
    ],
  },
  {
    key: "se-28",
    category: "optimization",
    tech: ["net", "csharp"],
    title: "ASP.NET Core API has 900 ms p99 from garbage collection when serializing large JSON",
    summary: "An export endpoint returning 20–50 MB JSON causes Gen2 GC pauses that slow every other request.",
    description: `## Context
An ASP.NET Core 8 API serves both small CRUD requests and a reporting endpoint that returns 20–50 MB of JSON built from EF Core query results.

## The problem
When reports run, p99 latency for all endpoints rises from 40 ms to ~900 ms. dotnet-counters shows Gen2 collections and Large Object Heap growth during each report.`,
    current: "p99 of ~900 ms across the API while reports are generated; frequent Gen2 GCs.",
    expected: "Other endpoints keep p99 under 80 ms while reports stream.",
    attempted: "Server GC with concurrent mode (default), increased instance memory. Copilot suggested GC.Collect after each report, which made things worse.",
    constraints: ".NET 8, EF Core 8. The JSON contract can't change, but streaming the response is fine.",
    difficulty: "ADVANCED",
    effort: "HALF_DAY",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "C# 12",
      framework: "ASP.NET Core 8, EF Core 8, System.Text.Json",
      runtime: ".NET 8 on Linux containers, 2 GB",
      reproSteps: "1. Run the sample API with the seeded data.\n2. Load test GET /api/items at 200 req/s while calling GET /reports/export every 5 s.\n3. Compare /api/items p99 with and without reports.",
    },
    outcome: "A streaming, allocation-light export that doesn't affect the rest of the API.",
    criteria: [
      "/api/items p99 under 80 ms while exports run every 5 s",
      "Export JSON byte-identical to the current output",
      "Gen2 collections reduced by at least 80% (dotnet-counters)",
    ],
  },
  {
    key: "se-29",
    category: "development-feature",
    tech: ["sqlite", "postgresql", "typescript"],
    title: "Offline-first sync with conflict resolution for a field-inspection app",
    summary: "Inspectors edit records offline for days; we need a sync protocol that merges changes without losing data.",
    description: `## Context
A field-inspection app (React Native, SQLite on device) syncs with a PostgreSQL backend. Inspectors work offline in basements for up to 3 days and the same record can be edited by two inspectors.

## The problem
Today we use "last write wins" on whole records. Supervisors report lost checklist answers and photos after sync, and occasional duplicate records when sync retries.`,
    current: "Lost edits and duplicate records after offline sessions; no visibility of conflicts.",
    expected: "Field-level merging, idempotent sync and explicit conflicts only when the same field changed on both sides.",
    attempted: "Timestamps per record (clock skew on devices caused wrong winners), evaluated CRDT libraries (unsure about schema migrations). Claude explained vector clocks but we need a practical design.",
    constraints: "Up to 20k records per device. Server is PostgreSQL 16 with a REST API. Photos sync separately.",
    difficulty: "EXPERT",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      language: "TypeScript",
      framework: "React Native 0.74 with SQLite, Node.js API, PostgreSQL 16",
      runtime: "Android/iOS clients, Kubernetes backend",
      reproSteps: "1. Use the simulator script to create two offline devices editing the same 100 records.\n2. Reconnect both and sync.\n3. Compare the merged result with the expected one.",
    },
    outcome: "A sync protocol (data model, change tracking, merge rules) with a working prototype against the simulator.",
    criteria: [
      "Zero lost field edits in the two-device simulator scenario",
      "Zero duplicate records after 50 retried syncs",
      "Conflicts on the same field are surfaced to the user, not silently resolved",
      "Unaffected by device clock skew of ±2 hours (test included)",
    ],
  },
  {
    key: "se-30",
    category: "development-feature",
    tech: ["redis", "go"],
    title: "Accurate sliding-window rate limiting across 6 Go instances with Redis",
    summary: "Our fixed-window limiter lets clients burst 2x their quota at window boundaries; we need an accurate distributed limiter.",
    description: `## Context
A public API (Go, 6 instances) enforces per-key quotas (e.g. 100 requests/minute) with \`INCR\` + \`EXPIRE\` fixed windows in Redis.

## The problem
Clients send 100 requests at 12:00:59 and 100 more at 12:01:00 — 200 in two seconds. Some partners exploit this. Adding a second Redis call per request also raised p99 by 4 ms.`,
    current: "Bursts of up to 2x the quota at window boundaries; extra latency from multiple Redis round trips.",
    expected: "No more than quota + 1% in any rolling 60 s, with one Redis round trip per request.",
    attempted: "Sorted-set sliding log (accurate but memory heavy at 40k keys), golang.org/x/time/rate (per-instance only). ChatGPT suggested a Lua script without explaining clock handling.",
    constraints: "Redis 7 (single primary + replica), 40k active keys, 25k req/s total.",
    difficulty: "ADVANCED",
    effort: "HALF_DAY",
    help: "COMPLETE_IMPLEMENTATION",
    template: {
      language: "Go 1.22",
      framework: "go-redis v9, Redis 7",
      runtime: "Kubernetes, 6 replicas",
      reproSteps: "1. Run the provided boundary-burst test against the current limiter.\n2. Count accepted requests in any rolling 60 s window.\n3. Measure added p99 latency.",
    },
    outcome: "A production-ready distributed limiter package with tests and benchmarks.",
    criteria: [
      "Accepted requests never exceed quota + 1% in any rolling 60 s (boundary test)",
      "One Redis round trip per request",
      "Added p99 latency under 1.5 ms at 25k req/s",
      "Memory under 50 MB in Redis for 40k active keys",
    ],
  },
];
