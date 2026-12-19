import assert from "node:assert/strict";
import { test } from "node:test";
import { createCircuitBreaker } from "./breaker.mjs";

const boom = () => Promise.reject(new Error("downstream down"));
const ok = (v = "ok") => () => Promise.resolve(v);

test("opens after failureThreshold consecutive failures and blocks calls during cooldown", async () => {
  let t = 0;
  const breaker = createCircuitBreaker({ failureThreshold: 2, cooldownMs: 500, now: () => t });

  await assert.rejects(() => breaker.execute(boom), /downstream down/);
  assert.equal(breaker.state, "closed");
  await assert.rejects(() => breaker.execute(boom), /downstream down/);
  assert.equal(breaker.state, "open");

  let called = false;
  await assert.rejects(
    () => breaker.execute(async () => { called = true; return "nope"; }),
    /open/i,
  );
  assert.equal(called, false);
});

test("allows only a single probe call when half-open after cooldown", async () => {
  let t = 0;
  const breaker = createCircuitBreaker({ failureThreshold: 1, cooldownMs: 100, now: () => t });
  await assert.rejects(() => breaker.execute(boom));
  assert.equal(breaker.state, "open");

  t = 150;
  let release;
  const first = breaker.execute(() => new Promise((r) => { release = () => r("recovered"); }));
  assert.equal(breaker.state, "half-open");

  // Second concurrent caller must NOT stampede the downstream while the probe is in flight.
  await assert.rejects(() => breaker.execute(ok("extra")), /half-open|open/i);

  release();
  assert.equal(await first, "recovered");
  assert.equal(breaker.state, "closed");
});

test("re-opens immediately on a failed half-open probe with reset cooldown", async () => {
  let t = 0;
  const breaker = createCircuitBreaker({ failureThreshold: 2, cooldownMs: 100, now: () => t });
  await assert.rejects(() => breaker.execute(boom));
  await assert.rejects(() => breaker.execute(boom));
  assert.equal(breaker.state, "open");

  t = 150;
  await assert.rejects(() => breaker.execute(boom), /downstream down/);
  assert.equal(breaker.state, "open");

  t = 200; // only 50ms since failed probe
  await assert.rejects(() => breaker.execute(ok()), /open/i);
});

test("a success resets the consecutive failure counter", async () => {
  const breaker = createCircuitBreaker({ failureThreshold: 2, cooldownMs: 100 });
  await assert.rejects(() => breaker.execute(boom));
  assert.equal(await breaker.execute(ok("fine")), "fine");
  await assert.rejects(() => breaker.execute(boom));
  assert.equal(breaker.state, "closed");
});
