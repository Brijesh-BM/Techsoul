export function createWebhookHandler(store) {
  return async function handle(event) {
    if (await store.hasDelivery(event.id)) return { status: "duplicate" };
    const order = await store.insertOrder(event.payload);
    await store.saveDelivery(event.id);
    return { status: "created", orderId: order.id };
  };
}
