import assert from "node:assert/strict";
import { test } from "node:test";
import { createTokenBucket } from "./bucket.mjs";

test("allows bursts up to capacity and refills proportionally over time", () => {
  let t = 0;
  const bucket = createTokenBucket({ capacity: 4, refillPerSecond: 2, now: () => t });

  assert.equal(bucket.tryConsume(4), true);
  assert.equal(bucket.tryConsume(1), false);

  t = 500; // +1 token
  assert.equal(bucket.tryConsume(1), true);
  assert.equal(bucket.tryConsume(1), false);

  t = 10_000; // capped at capacity
  assert.equal(bucket.available(), 4);
});

test("ignores backward clock jumps instead of subtracting tokens", () => {
  let t = 10_000;
  const bucket = createTokenBucket({ capacity: 5, refillPerSecond: 1, now: () => t });
  assert.equal(bucket.tryConsume(2), true); // 3 left

  t = 5_000; // NTP step backwards
  assert.equal(bucket.available(), 3);
  assert.equal(bucket.tryConsume(3), true);
});

test("rejects invalid cost values (zero, negative, NaN, or exceeding capacity)", () => {
  const bucket = createTokenBucket({ capacity: 5, refillPerSecond: 1, now: () => 0 });
  for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => bucket.tryConsume(bad), RangeError);
  }
  assert.equal(bucket.tryConsume(6), false);
  assert.equal(bucket.available(), 5);
});
