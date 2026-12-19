/**
 * Explore query (v1 §7.2–7.4, Blueprint D.3), carried entirely in the URL so every view is
 * shareable and bookmarkable. Pure module: parsing never throws; unknown values fall back
 * to defaults.
 */
import { Difficulty, EstimatedEffort, HelpLevel } from "@/generated/prisma/enums";

export const SORTS = {
  relevance: "Best match",
  newest: "Newest",
  needs: "Needs solutions",
  active: "Recently active",
  discussed: "Most discussed",
  solutions: "Most solutions",
  updated: "Recently updated",
} as const;
export type Sort = keyof typeof SORTS;

export const STATUS_FILTERS = {
  open: "Open (accepting solutions)",
  resolved: "Resolved",
  closed: "Closed",
  all: "All public",
} as const;
export type StatusFilter = keyof typeof STATUS_FILTERS;

export const POSTED_FILTERS = { "7d": "Past week", "30d": "Past month", "90d": "Past 3 months", "365d": "Past year" } as const;
export type PostedFilter = keyof typeof POSTED_FILTERS;

/** One-click filters shown above the results. `mine` needs a signed-in viewer with skills set. */
export const TOGGLES = {
  materials: "Materials attached",
  promise: "Review time promised",
  mine: "Matches my skills",
} as const;
export type Toggle = keyof typeof TOGGLES;

export const PAGE_SIZE = 20;
const SLUG = /^[a-z0-9-]{1,60}$/;

export type ExploreQuery = {
  q: string;
  domain: string | null;
  type: string | null;
  tech: string | null;
  difficulty: Difficulty | null;
  effort: EstimatedEffort | null;
  help: HelpLevel | null;
  status: StatusFilter;
  posted: PostedFilter | null;
  materials: boolean;
  promise: boolean;
  mine: boolean;
  sort: Sort;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
const oneOf = <T extends string>(value: string, allowed: readonly T[]): T | null =>
  (allowed as readonly string[]).includes(value) ? (value as T) : null;

export function parseExploreParams(raw: RawParams): ExploreQuery {
  const q = first(raw.q).replace(/\s+/g, " ").slice(0, 120);
  const slug = (key: string) => {
    const v = first(raw[key]).toLowerCase();
    return SLUG.test(v) ? v : null;
  };
  const requestedSort = oneOf(first(raw.sort), Object.keys(SORTS) as Sort[]);
  // "Best match" only makes sense with a search term.
  const sort: Sort = requestedSort && !(requestedSort === "relevance" && !q) ? requestedSort : q ? "relevance" : "newest";
  const page = Number.parseInt(first(raw.page), 10);

  return {
    q,
    domain: slug("domain"),
    type: slug("type"),
    tech: slug("tech"),
    difficulty: oneOf(first(raw.difficulty), Object.values(Difficulty)),
    effort: oneOf(first(raw.effort), Object.values(EstimatedEffort)),
    help: oneOf(first(raw.help), Object.values(HelpLevel)),
    status: oneOf(first(raw.status), Object.keys(STATUS_FILTERS) as StatusFilter[]) ?? "open",
    posted: oneOf(first(raw.posted), Object.keys(POSTED_FILTERS) as PostedFilter[]),
    materials: first(raw.materials) === "1",
    promise: first(raw.promise) === "1",
    mine: first(raw.mine) === "1",
    sort,
    page: Number.isFinite(page) && page >= 1 && page <= 500 ? page : 1,
  };
}

/** URL for a query, omitting defaults so links stay short. `patch` overrides fields (and resets the page). */
export function exploreHref(query: ExploreQuery, patch: Partial<ExploreQuery> = {}): string {
  const next = { ...query, page: 1, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  for (const key of ["domain", "type", "tech", "difficulty", "effort", "help", "posted"] as const) {
    const v = next[key];
    if (v) params.set(key, v);
  }
  if (next.status !== "open") params.set("status", next.status);
  for (const key of Object.keys(TOGGLES) as Toggle[]) if (next[key]) params.set(key, "1");
  const defaultSort = next.q ? "relevance" : "newest";
  if (next.sort !== defaultSort) params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  const s = params.toString();
  return s ? `/explore?${s}` : "/explore";
}

/** Number of active filters (not counting search text, sort or page). */
export function activeFilterCount(query: ExploreQuery): number {
  return (
    [query.domain, query.type, query.tech, query.difficulty, query.effort, query.help, query.posted, query.materials, query.promise, query.mine].filter(Boolean).length +
    (query.status !== "open" ? 1 : 0)
  );
}

export const POSTED_DAYS: Record<PostedFilter, number> = { "7d": 7, "30d": 30, "90d": 90, "365d": 365 };
