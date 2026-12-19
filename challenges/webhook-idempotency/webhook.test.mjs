import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "./store.mjs";
import { createWebhookHandler } from "./webhook.mjs";

const event = (id, extra = {}) => ({ id, payload: { item: "book", ...extra } });

test("a retried delivery creates one order", async () => {
  const store = createStore();
  const handle = createWebhookHandler(store);
  assert.equal((await handle(event("a"))).status, "created");
  assert.equal((await handle(event("a"))).status, "duplicate");
  assert.equal(store.orders.length, 1);
});

test("retries that arrive at the same moment create one order", async () => {
  const store = createStore();
  const handle = createWebhookHandler(store);
  const results = await Promise.all(Array.from({ length: 5 }, () => handle(event("b"))));
  assert.equal(store.orders.length, 1);
  assert.equal(results.filter((r) => r.status === "created").length, 1);
});

test("a delivery that failed can be retried", async () => {
  const store = createStore();
  const handle = createWebhookHandler(store);
  await assert.rejects(handle(event("c", { fail: true })), /unavailable/);
  assert.equal((await handle(event("c"))).status, "created");
  assert.equal(store.orders.length, 1);
});

test("different deliveries don't block each other", async () => {
  const store = createStore();
  const handle = createWebhookHandler(store);
  await Promise.all([handle(event("d")), handle(event("e"))]);
  assert.equal(store.orders.length, 2);
});
