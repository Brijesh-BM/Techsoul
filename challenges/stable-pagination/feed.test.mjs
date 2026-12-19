import assert from "node:assert/strict";
import { test } from "node:test";
import { listPage } from "./feed.mjs";

/** ids 1..n; every three posts share a timestamp. */
const table = (n) => Array.from({ length: n }, (_, i) => ({ id: i + 1, createdAt: Math.floor(i / 3) * 1000 }));
const ids = (page) => page.items.map((p) => p.id);

function readAll(rows, limit, between = () => {}) {
  const seen = [];
  let cursor;
  for (let page = 0; page < 100; page++) {
    const result = listPage(rows, { limit, cursor });
    seen.push(...ids(result));
    if (!result.nextCursor) return seen;
    cursor = result.nextCursor;
    between(rows, page);
  }
  throw new Error("pagination never ended");
}

test("newest first, ties broken by id, whatever order the table returns", () => {
  const rows = table(9).sort((a, b) => ((a.id * 7) % 9) - ((b.id * 7) % 9));
  assert.deepEqual(readAll(rows, 2), [9, 8, 7, 6, 5, 4, 3, 2, 1]);
});

test("new posts between pages cause no duplicates", () => {
  const seen = readAll(table(9), 3, (rows, page) => rows.push({ id: 100 + page, createdAt: 99_000 + page }));
  assert.deepEqual(seen, [9, 8, 7, 6, 5, 4, 3, 2, 1]);
});

test("deleting a post already seen skips nothing", () => {
  const seen = readAll(table(9), 3, (rows, page) => {
    if (page === 0) rows.splice(rows.findIndex((r) => r.id === 7), 1);
  });
  assert.deepEqual(seen, [9, 8, 7, 6, 5, 4, 3, 2, 1]);
});

test("the last full page has no next cursor", () => {
  const first = listPage(table(4), { limit: 2 });
  assert.equal(listPage(table(4), { limit: 2, cursor: first.nextCursor }).nextCursor, null);
});

test("a tampered cursor is rejected", () => {
  for (const cursor of ["garbage", "12", "%%%"]) assert.throws(() => listPage(table(4), { cursor }), RangeError);
});
