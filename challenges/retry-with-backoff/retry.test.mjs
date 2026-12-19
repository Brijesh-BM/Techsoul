import assert from "node:assert/strict";
import { test } from "node:test";
import { retry } from "./retry.mjs";

function setup(errors) {
  const waits = [];
  let calls = 0;
  const fn = async () => {
    const error = errors[calls++];
    if (error) throw error;
    return "ok";
  };
  return { fn, waits, calls: () => calls, options: { sleep: async (ms) => void waits.push(ms), random: () => 0.5 } };
}
const http = (status, extra = {}) => Object.assign(new Error(`HTTP ${status}`), { status, ...extra });

test("retries means retries: one first try, then that many more", async () => {
  const s = setup([http(500), http(502), http(503)]);
  assert.equal(await retry(s.fn, { ...s.options, retries: 3 }), "ok");
  assert.equal(s.calls(), 4);
});

test("waits grow exponentially with jitter, up to the cap, and not after the last try", async () => {
  const s = setup(Array(5).fill(http(500)));
  await assert.rejects(retry(s.fn, { ...s.options, retries: 4, baseMs: 100, capMs: 300 }), /HTTP 500/);
  assert.deepEqual(s.waits, [50, 100, 150, 150]);
});

test("a request that can never succeed is not retried", async () => {
  const s = setup([http(400)]);
  await assert.rejects(retry(s.fn, s.options), /HTTP 400/);
  assert.equal(s.calls(), 1);
});

test("429 and network errors are retried, honouring retryAfterMs", async () => {
  const s = setup([http(429, { retryAfterMs: 700 }), new Error("socket hang up")]);
  assert.equal(await retry(s.fn, s.options), "ok");
  assert.equal(s.waits[0], 700);
});

test("aborting stops further attempts", async () => {
  const controller = new AbortController();
  const s = setup(Array(5).fill(http(500)));
  const sleep = async () => controller.abort(new Error("cancelled"));
  await assert.rejects(retry(s.fn, { ...s.options, sleep, signal: controller.signal }), /cancelled/);
  assert.equal(s.calls(), 1);
});
