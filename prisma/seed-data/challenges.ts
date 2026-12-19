/**
 * Practice challenges: small, self-contained programs with a real bug and a test file that fails
 * until it is fixed. The code lives in challenges/<key>/ and is attached to the problem as a zip.
 * Seed with `npm run db:seed:challenges -- --owner <email>`.
 */
import type { StarterProblem } from "./launch";

export type Challenge = Omit<StarterProblem, "template" | "current" | "expected" | "attempted" | "outcome" | "criteria" | "help" | "description" | "category"> & {
  domain: "software-engineering" | "ai-ml";
  category: "bug-error" | "optimization" | "ai-ml";
  /** What the code does and where it is used. */
  context: string;
  current: string;
  expected: string;
};

const se = "software-engineering" as const;
const ai = "ai-ml" as const;

export const challenges: Challenge[] = [
  {
    key: "webhook-idempotency", domain: se, category: "bug-error", tech: ["javascript", "node-js"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Webhook retries create duplicate orders",
    summary: "A payment provider resends webhooks it thinks were lost, and customers end up with two orders for one purchase.",
    context: "A webhook handler turns each delivery from a payment provider into an order. The provider retries, sometimes while the first attempt is still running.",
    current: "Retries that overlap create several orders, because the handler checks and records the delivery in two separate steps.",
    expected: "Exactly one order per delivery id, and a delivery whose processing failed can still be retried.",
  },
  {
    key: "sliding-rate-limiter", domain: se, category: "bug-error", tech: ["javascript", "node-js"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Rate limiter lets twice the limit through at window edges",
    summary: "Clients can send double their quota by timing requests around the minute boundary, and memory use keeps growing.",
    context: "An API gateway limits each client to a number of requests per time window.",
    current: "A fixed window allows a full quota just before and again just after the boundary, and idle clients are never forgotten.",
    expected: "Never more than the limit in any window-long span, no needless refusals, and idle keys released.",
  },
  {
    key: "ttl-lru-cache", domain: se, category: "bug-error", tech: ["javascript", "node-js"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Cache evicts hot entries and stampedes the database",
    summary: "A cache in front of the database drops frequently read keys, ignores falsy values and loads the same key many times at once.",
    context: "A service keeps an in-memory cache with a size limit and expiry in front of slow queries.",
    current: "Eviction ignores reads, 0 and false count as misses, and concurrent misses all hit the database.",
    expected: "Least-recently-used eviction, correct expiry, and one load per key however many callers are waiting.",
  },
  {
    key: "retry-with-backoff", domain: se, category: "bug-error", tech: ["javascript", "node-js"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Retry helper hammers a struggling service",
    summary: "The shared retry function retries errors that can never succeed, waits too little and cannot be cancelled.",
    context: "Every outgoing API call in a backend goes through one retry helper.",
    current: "All errors are retried on a linear delay with no cap or jitter, the last failure still sleeps, and cancellation is ignored.",
    expected: "Capped exponential backoff with jitter, only retryable errors retried, Retry-After honoured and abort respected.",
  },
  {
    key: "connection-pool-leak", domain: se, category: "bug-error", tech: ["javascript", "node-js", "postgresql"], difficulty: "ADVANCED", effort: "HALF_DAY",
    title: "Connection pool leaks until the service stops responding",
    summary: "After a few failed queries the pool has no connections left and every request waits forever.",
    context: "A small connection pool sits between a web service and its database.",
    current: "Connections are lost when work throws, the size limit is exceeded under load and waiters never time out.",
    expected: "No leaks, never more than the configured size, first-come first-served waiting with a timeout.",
  },
  {
    key: "stable-pagination", domain: se, category: "bug-error", tech: ["javascript", "node-js", "postgresql"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Infinite scroll shows some posts twice and skips others",
    summary: "While people scroll a feed, new and deleted posts shift the page offsets so items repeat or vanish.",
    context: "A feed is served page by page, newest first, while posts are being added and removed.",
    current: "Pages are addressed by offset and sorted by time only, so results move between requests.",
    expected: "A cursor that is stable under inserts and deletes, with deterministic ordering and rejected tampering.",
  },
  {
    key: "n-plus-one-feed", domain: se, category: "optimization", tech: ["javascript", "node-js", "postgresql"], difficulty: "BEGINNER", effort: "UNDER_2_HOURS",
    title: "Feed endpoint makes a hundred queries for fifty posts",
    summary: "Loading the feed queries the author and comment count separately for every post, so it slows down as it grows.",
    context: "An endpoint returns the posts a user follows, with each author's name and comment count.",
    current: "Two extra queries are made per post.",
    expected: "The same response with at most three queries, however many posts there are.",
  },
  {
    key: "streaming-csv-parser", domain: se, category: "bug-error", tech: ["javascript", "node-js"], difficulty: "ADVANCED", effort: "HALF_DAY",
    title: "CSV import corrupts rows in large files",
    summary: "Uploads arrive in chunks, and the importer breaks quoted fields and non-English names at random places.",
    context: "An import job reads CSV files as a stream of byte chunks.",
    current: "Each chunk is decoded and split on its own, so rows, quotes and multi-byte characters break at chunk edges.",
    expected: "Correct RFC 4180 parsing wherever the chunks split, yielding each record as soon as it is complete.",
  },
  {
    key: "train-test-leakage", domain: ai, category: "ai-ml", tech: ["python"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Model scores well offline and fails on new users",
    summary: "Evaluation looks excellent, but the same users appear in training and test and scaling uses test data.",
    context: "A data preparation step splits rows from many users and standardises a feature before training.",
    current: "Rows are shuffled individually and the mean and deviation are computed on all the data.",
    expected: "A split by user with statistics taken from the training rows only, reproducible from the seed.",
  },
  {
    key: "classification-metrics", domain: ai, category: "ai-ml", tech: ["python"], difficulty: "BEGINNER", effort: "UNDER_2_HOURS",
    title: "Evaluation script reports the wrong F1 score",
    summary: "The team's metrics function disagrees with standard libraries and crashes when a class is never predicted.",
    context: "A shared function computes precision, recall and F1 for model comparisons.",
    current: "F1 is derived from averaged precision and recall, predicted-only classes are ignored and empty denominators crash.",
    expected: "Correct macro, micro and weighted averages, zero for undefined scores and clear errors for bad input.",
  },
  {
    key: "non-max-suppression", domain: ai, category: "ai-ml", tech: ["python"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Object detector drops boxes that don't even overlap",
    summary: "After post-processing, clearly separate objects disappear and the least confident box wins.",
    context: "Non-max suppression cleans up the raw boxes from an object detector.",
    current: "Disjoint boxes get a high overlap score, scores sort the wrong way and classes suppress each other.",
    expected: "Correct overlap, per-class suppression that keeps the most confident box.",
  },
  {
    key: "retrieval-chunking", domain: ai, category: "ai-ml", tech: ["python"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "RAG answers miss facts split across chunks",
    summary: "The document chunker cuts words in half and mis-sizes the overlap, so retrieval misses relevant passages.",
    context: "Documents are cut into overlapping chunks before they are embedded for retrieval.",
    current: "Chunks are cut by character count, splitting words and producing redundant tail chunks.",
    expected: "Word-based chunks with an exact overlap, nothing lost and original formatting preserved.",
  },
  {
    key: "padding-mask-pooling", domain: ai, category: "ai-ml", tech: ["python"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Sentence embeddings change with the batch size",
    summary: "The same sentence gets a different vector depending on what else is in its batch.",
    context: "A text encoder batches token sequences and averages token vectors into one embedding.",
    current: "Padding is included in the average, the mask is guessed from token ids and truncation drops the end token.",
    expected: "A length-based mask, masked mean pooling and truncation that keeps the end token.",
  },
  {
    key: "early-stopping-and-schedule", domain: ai, category: "ai-ml", tech: ["python"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Training restores the wrong checkpoint",
    summary: "The best model is silently overwritten by later epochs and the first training step runs with a learning rate of zero.",
    context: "A training loop uses a warmup and cosine schedule with early stopping.",
    current: "The best weights are a reference not a copy, patience is off by one and warmup starts at zero.",
    expected: "A true snapshot of the best weights, exact patience and a schedule with correct endpoints.",
  },
  {
    key: "logistic-regression-training", domain: ai, category: "ai-ml", tech: ["python"], difficulty: "ADVANCED", effort: "HALF_DAY",
    title: "Training loop diverges and crashes with math errors",
    summary: "A from-scratch classifier overflows, takes the log of zero and gets worse with every epoch.",
    context: "A logistic regression trained with batch gradient descent is used as a baseline.",
    current: "The update goes uphill, the bias never changes and the loss and sigmoid overflow at extremes.",
    expected: "Stable maths, converging gradient descent and regularisation applied to weights only.",
  },
  {
    key: "circuit-breaker", domain: se, category: "bug-error", tech: ["javascript", "node-js"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Circuit breaker lets a thundering herd hit a recovering service",
    summary: "After cooldown expires, every concurrent request rushes through at once and knocks the downstream back down.",
    context: "A circuit breaker wraps calls to a flaky external API.",
    current: "The breaker skips the half-open state entirely and never resets its cooldown on a failed probe.",
    expected: "Transition to half-open, allow exactly one probe call while concurrent callers fail fast, and reset cooldown if the probe fails.",
  },
  {
    key: "token-bucket-limiter", domain: se, category: "bug-error", tech: ["javascript", "node-js"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Token bucket drains tokens when the system clock steps backward",
    summary: "An NTP clock adjustment produces negative elapsed time and silently rejects healthy requests.",
    context: "An API middleware uses a token bucket to allow short bursts while capping sustained rate.",
    current: "Backward clock deltas subtract tokens and invalid cost values silently corrupt the bucket.",
    expected: "Clamp backward deltas to zero, validate cost values strictly, and keep refill proportional up to capacity.",
  },
  {
    key: "async-batch-loader", domain: se, category: "bug-error", tech: ["javascript", "node-js"], difficulty: "ADVANCED", effort: "HALF_DAY",
    title: "Batch loader hangs callers and swallows per-item errors",
    summary: "When the underlying batch fetch throws or returns an Error for one row, every waiter hangs forever.",
    context: "A microtask batch loader coalesces concurrent lookups into a single database round trip.",
    current: "Unhandled batch rejections hang callers, length mismatches go unchecked, and Error slots resolve instead of rejecting.",
    expected: "Preserve ordering, reject individual Error slots, and reject all callers cleanly on batch failure or length mismatch.",
  },
  {
    key: "softmax-numerical-stability", domain: ai, category: "ai-ml", tech: ["python"], difficulty: "BEGINNER", effort: "UNDER_2_HOURS",
    title: "Softmax and cross-entropy overflow to NaN on large logits",
    summary: "Confident model outputs crash evaluation with OverflowError or infinite loss.",
    context: "A lightweight inference helper computes temperature-scaled softmax probabilities and cross-entropy loss.",
    current: "Raw exponentials overflow on large logits and taking log(prob) returns inf on extreme wrong predictions.",
    expected: "Shift logits before exponentiating, compute log-sum-exp directly for cross-entropy, and reject invalid inputs.",
  },
  {
    key: "cosine-similarity-search", domain: ai, category: "ai-ml", tech: ["python"], difficulty: "BEGINNER", effort: "UNDER_2_HOURS",
    title: "Vector search crashes on zero embeddings and returns unstable rankings",
    summary: "Empty document embeddings raise ZeroDivisionError and tied scores shuffle between runs.",
    context: "A retrieval helper ranks candidate documents against a query embedding using cosine similarity.",
    current: "Zero vectors divide by zero, dimension mismatches are ignored, and tied scores are not ordered deterministically.",
    expected: "Return 0.0 for zero vectors, validate dimensions, handle non-positive k, and break ties by doc id.",
  },
  {
    key: "confusion-matrix-calibration", domain: ai, category: "ai-ml", tech: ["python"], difficulty: "INTERMEDIATE", effort: "UNDER_2_HOURS",
    title: "Calibration metric crashes at 1.0 and misweights small bins",
    summary: "Expected Calibration Error throws IndexError on perfectly confident predictions and overweights rare bins.",
    context: "A model evaluation script computes Expected Calibration Error (ECE) over predicted probabilities.",
    current: "p=1.0 indexes past the last bin and non-empty bins are averaged equally instead of weighted by count.",
    expected: "Assign p=1.0 to the final bin, weight each bin gap by its sample fraction, and validate inputs.",
  },
];

const isPython = (c: Challenge) => c.domain === "ai-ml";
export const testCommand = (c: Challenge) => (isPython(c) ? "python -m unittest" : "node --test");

/** The fields of a problem, as the quality checklist and the database expect them. */
export function toProblem(c: Challenge) {
  const command = testCommand(c);
  const runtime = isPython(c) ? "Python 3.10 or newer, standard library only" : "Node.js 22 or newer, no dependencies";
  const criteria = [
    `\`${command}\` passes every test, with the test file unchanged`,
    "The explanation says what caused each failure and why the fix is right",
    "No new third-party dependencies",
  ];
  return {
    key: c.key,
    category: c.category,
    tech: c.tech,
    title: c.title,
    summary: c.summary,
    description: `## Context\n${c.context}\n\n## Your task\nDownload the attached code, run \`${command}\` and fix the implementation until every test passes.\n\n## Evidence to attach\nThe test output from your run, and your changed file or a pull request.`,
    current: c.current,
    expected: c.expected,
    attempted: "This is a practice challenge: the code and failing tests are provided, and no fix has been applied yet.",
    difficulty: c.difficulty,
    effort: c.effort,
    help: "TECHNICAL_SOLUTION" as const,
    template: (isPython(c)
      ? {
          model: "No trained model needed: the challenge is in the surrounding code",
          dataset: "Small synthetic examples built inside the test file.",
          currentMetrics: "Some tests fail on the starter code",
          targetMetrics: "All tests pass",
          frameworkVersions: runtime,
        }
      : { language: "JavaScript (ES modules)", runtime, reproSteps: `1. Unzip the attached code\n2. Run ${command}\n3. Read the failing tests` }) as Record<string, string>,
    outcome: "A corrected implementation that passes the provided tests, with a short explanation.",
    criteria,
  };
}

export function readme(c: Challenge): string {
  const p = toProblem(c);
  return `# ${c.title}\n\n${c.summary}\n\n${p.description}\n\n## Solved when\n${p.criteria.map((t) => `- ${t}`).join("\n")}\n\n## Needs\n${isPython(c) ? "Python 3.10 or newer" : "Node.js 22 or newer"}. No installation.\n`;
}
