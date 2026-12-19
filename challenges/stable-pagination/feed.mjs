/**
 * One page of posts, newest first. `rows` is the table as it is right now.
 * Returns { items, nextCursor }.
 */
export function listPage(rows, { limit = 20, cursor } = {}) {
  const offset = cursor ? Number(cursor) : 0;
  const sorted = [...rows].sort((a, b) => b.createdAt - a.createdAt);
  const items = sorted.slice(offset, offset + limit);
  return { items, nextCursor: items.length === limit ? String(offset + limit) : null };
}
