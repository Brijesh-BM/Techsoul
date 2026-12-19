/**
 * Batches concurrent key lookups within the same microtask tick into one call to `batchFn(keys)`.
 * `batchFn` returns a Promise resolving to an array of values or Error instances aligned with `keys`.
 */
export function createBatchLoader(batchFn) {
  let queue = [];
  let scheduled = false;

  async function flush() {
    const batch = queue;
    queue = [];
    scheduled = false;
    const keys = batch.map((entry) => entry.key);
    const values = await batchFn(keys);
    for (let i = 0; i < batch.length; i++) {
      batch[i].resolve(values[i]);
    }
  }

  return {
    load(key) {
      return new Promise((resolve, reject) => {
        queue.push({ key, resolve, reject });
        if (!scheduled) {
          scheduled = true;
          queueMicrotask(flush);
        }
      });
    },
  };
}
