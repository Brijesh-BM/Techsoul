import assert from "node:assert/strict";
import { test } from "node:test";
import { createDb } from "./db.mjs";
import { loadFeed } from "./feed.mjs";

const data = {
  users: [{ id: 1, name: "Ana" }, { id: 2, name: "Ben" }],
  posts: Array.from({ length: 50 }, (_, i) => ({ id: i + 1, title: `Post ${i + 1}`, authorId: i === 3 ? 99 : (i % 2) + 1, followers: ["me"] })),
  comments: [{ postId: 1 }, { postId: 1 }, { postId: 5 }],
};

test("returns the same feed", async () => {
  const feed = await loadFeed(createDb(data), "me");
  assert.equal(feed.length, 50);
  assert.deepEqual(feed[0], { id: 1, title: "Post 1", author: "Ana", comments: 2 });
  assert.deepEqual(feed[1], { id: 2, title: "Post 2", author: "Ben", comments: 0 });
  assert.equal(feed[3].author, null);
});

test("uses at most three queries for any number of posts", async () => {
  const db = createDb(data);
  await loadFeed(db, "me");
  assert.ok(db.queries <= 3, `made ${db.queries} queries`);
});

test("asks for each author once", async () => {
  const db = createDb(data);
  let asked = [];
  const findByIds = db.users.findByIds;
  db.users.findByIds = async (ids) => ((asked = ids), findByIds(ids));
  await loadFeed(db, "me");
  assert.deepEqual([...asked].sort((a, b) => a - b), [1, 2, 99]);
});

test("an empty feed needs one query", async () => {
  const db = createDb(data);
  assert.deepEqual(await loadFeed(db, "nobody"), []);
  assert.equal(db.queries, 1);
});
