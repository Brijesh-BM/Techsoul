import assert from "node:assert/strict";
import { test } from "node:test";
import { createBatchLoader } from "./loader.mjs";

test("batches concurrent loads and preserves result order", async () => {
  const calls = [];
  const loader = createBatchLoader(async (keys) => {
    calls.push(keys);
    return keys.map((k) => `val:${k}`);
  });

  const results = await Promise.all([loader.load("b"), loader.load("a"), loader.load("c")]);
  assert.deepEqual(calls, [["b", "a", "c"]]);
  assert.deepEqual(results, ["val:b", "val:a", "val:c"]);
});

test("rejects individual items when batchFn returns an Error for that slot", async () => {
  const loader = createBatchLoader(async (keys) =>
    keys.map((k) => (k === "bad" ? new Error("missing row") : `ok:${k}`)),
  );

  const settled = await Promise.allSettled([loader.load("good"), loader.load("bad")]);
  assert.equal(settled[0].status, "fulfilled");
  assert.equal(settled[0].value, "ok:good");
  assert.equal(settled[1].status, "rejected");
  assert.match(settled[1].reason.message, /missing row/);
});

test("rejects every caller cleanly when batchFn throws", async () => {
  const loader = createBatchLoader(async () => {
    throw new Error("db unavailable");
  });
  const settled = await Promise.allSettled([loader.load(1), loader.load(2)]);
  assert.equal(settled[0].status, "rejected");
  assert.equal(settled[1].status, "rejected");
  assert.match(settled[0].reason.message, /db unavailable/);
});

test("rejects callers when batchFn returns a mismatched length", async () => {
  const loader = createBatchLoader(async () => ["only-one"]);
  const settled = await Promise.allSettled([loader.load(1), loader.load(2)]);
  assert.equal(settled[0].status, "rejected");
  assert.equal(settled[1].status, "rejected");
});
