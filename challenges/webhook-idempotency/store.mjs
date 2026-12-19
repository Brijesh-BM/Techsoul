/** In-memory stand-in for the database. Every call takes a tick, like a real one. */
const tick = () => new Promise((resolve) => setImmediate(resolve));

export function createStore() {
  const deliveries = new Set();
  const orders = [];
  return {
    orders,
    async hasDelivery(id) {
      await tick();
      return deliveries.has(id);
    },
    async saveDelivery(id) {
      await tick();
      deliveries.add(id);
    },
    /** Atomic, like INSERT ... ON CONFLICT DO NOTHING: true only for the first caller. */
    async claimDelivery(id) {
      await tick();
      if (deliveries.has(id)) return false;
      deliveries.add(id);
      return true;
    },
    async releaseDelivery(id) {
      await tick();
      deliveries.delete(id);
    },
    async insertOrder(payload) {
      await tick();
      if (payload.fail) throw new Error("database unavailable");
      const order = { id: orders.length + 1, ...payload };
      orders.push(order);
      return order;
    },
  };
}
