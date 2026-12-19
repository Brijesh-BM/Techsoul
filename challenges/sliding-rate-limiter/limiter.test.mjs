import assert from "node:assert/strict";
import { test } from "node:test";
import { RateLimiter } from "./limiter.mjs";

function setup(limit = 3, windowMs = 1000) {
  const clock = { t: 0 };
  return { clock, limiter: new RateLimiter({ limit, windowMs, now: () => clock.t }) };
}

test("allows up to the limit, per key", () => {
  const { limiter } = setup();
  assert.deepEqual([1, 2, 3, 4].map(() => limiter.allow("a")), [true, true, true, false]);
  assert.equal(limiter.allow("b"), true);
});

test("no burst across a window boundary", () => {
  const { clock, limiter } = setup();
  clock.t = 900;
  [1, 2, 3].forEach(() => assert.equal(limiter.allow("a"), true));
  clock.t = 1100;
  assert.equal(limiter.allow("a"), false);
  clock.t = 1900;
  assert.equal(limiter.allow("a"), true);
});

test("never more than the limit in any window, and never refuses without reason", () => {
  const { clock, limiter } = setup(5, 1000);
  const accepted = [];
  let seed = 7;
  for (let i = 0; i < 3000; i++) {
    seed = (seed * 48271) % 2147483647;
    clock.t += seed % 150;
    const recent = accepted.filter((t) => t > clock.t - 1000).length;
    const ok = limiter.allow("a");
    assert.equal(ok, recent < 5, `request at ${clock.t} with ${recent} in the last second`);
    if (ok) accepted.push(clock.t);
  }
});

test("forgets idle keys", () => {
  const { clock, limiter } = setup();
  for (let i = 0; i < 1000; i++) limiter.allow(`user-${i}`);
  clock.t = 5000;
  limiter.allow("fresh");
  assert.ok(limiter.size() <= 1, `still holding ${limiter.size()} keys`);
});
