import assert from "node:assert/strict";
import { test } from "node:test";
import { createPool } from "./pool.mjs";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function factory() {
  let made = 0;
  return { made: () => made, create: async () => (await wait(1), { id: ++made }) };
}
/** Fails the test instead of hanging when a connection is never handed back. */
const soon = (promise) => Promise.race([promise, wait(500).then(() => Promise.reject(new Error("timed out: a connection was lost")))]);

test("never creates more than `size` connections", async () => {
  const f = factory();
  const pool = createPool({ create: f.create, size: 2 });
  await soon(Promise.all(Array.from({ length: 10 }, () => pool.withConnection(() => wait(2)))));
  assert.equal(f.made(), 2);
});

test("a connection comes back when the work throws", async () => {
  const pool = createPool({ create: factory().create, size: 1 });
  await assert.rejects(pool.withConnection(async () => Promise.reject(new Error("query failed"))), /query failed/);
  assert.equal(await soon(pool.withConnection(async (c) => c.id)), 1);
});

test("waiting callers are served in the order they arrived", async () => {
  const pool = createPool({ create: factory().create, size: 1 });
  const order = [];
  await soon(Promise.all([1, 2, 3, 4].map((n) => pool.withConnection(async () => void order.push(n)))));
  assert.deepEqual(order, [1, 2, 3, 4]);
});

test("a caller gives up after the timeout, and no connection is lost", async () => {
  const pool = createPool({ create: factory().create, size: 1, acquireTimeoutMs: 20 });
  const slow = pool.withConnection(() => wait(60));
  await wait(5);
  await assert.rejects(soon(pool.withConnection(async () => {})), (e) => e.code === "ACQUIRE_TIMEOUT");
  await slow;
  assert.equal(await soon(pool.withConnection(async (c) => c.id)), 1);
});

test("a failed create doesn't use up a slot", async () => {
  let attempts = 0;
  const create = async () => {
    await wait(1);
    if (++attempts === 1) throw new Error("refused");
    return { id: attempts };
  };
  const pool = createPool({ create, size: 1 });
  const first = pool.withConnection(async () => {});
  const second = pool.withConnection(async (c) => c.id);
  await assert.rejects(first, /refused/);
  assert.equal(await soon(second), 2);
});
