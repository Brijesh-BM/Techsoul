import assert from "node:assert/strict";
import { test } from "node:test";
import { Cache } from "./cache.mjs";

function setup(max = 2, ttlMs = 100) {
  const clock = { t: 0 };
  return { clock, cache: new Cache({ max, ttlMs, now: () => clock.t }) };
}

test("reading an entry protects it from eviction", () => {
  const { cache } = setup();
  cache.set("a", 1);
  cache.set("b", 2);
  cache.get("a");
  cache.set("c", 3);
  assert.equal(cache.get("a"), 1);
  assert.equal(cache.get("b"), undefined);
});

test("overwriting a key evicts nothing", () => {
  const { cache } = setup();
  cache.set("a", 1);
  cache.set("b", 2);
  cache.set("b", 3);
  assert.equal(cache.get("a"), 1);
});

test("0, false and empty string are real values", () => {
  const { cache } = setup(3);
  cache.set("a", 0);
  cache.set("b", false);
  cache.set("c", "");
  assert.deepEqual([cache.get("a"), cache.get("b"), cache.get("c")], [0, false, ""]);
});

test("expired entries are gone, including from memory once read", () => {
  const { clock, cache } = setup();
  cache.set("a", 1);
  clock.t = 100;
  assert.equal(cache.get("a"), undefined);
  assert.equal(cache.size, 0);
});

test("concurrent misses load once", async () => {
  const { cache } = setup();
  let calls = 0;
  const load = async () => {
    calls++;
    await new Promise((r) => setImmediate(r));
    return "value";
  };
  const values = await Promise.all([1, 2, 3].map(() => cache.getOrLoad("a", load)));
  assert.deepEqual(values, ["value", "value", "value"]);
  assert.equal(calls, 1);
});

test("a failed load is not remembered", async () => {
  const { cache } = setup();
  const fail = async () => {
    throw new Error("down");
  };
  await assert.rejects(cache.getOrLoad("a", fail), /down/);
  assert.equal(await cache.getOrLoad("a", async () => "ok"), "ok");
});
