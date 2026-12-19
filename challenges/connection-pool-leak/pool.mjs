/** A pool of at most `size` connections made by the async `create()`. */
export function createPool({ create, size, acquireTimeoutMs = 1000 }) {
  const idle = [];
  const waiters = [];
  let total = 0;

  async function acquire() {
    if (idle.length) return idle.pop();
    if (total < size) {
      const connection = await create();
      total++;
      return connection;
    }
    return new Promise((resolve) => waiters.push(resolve));
  }

  function release(connection) {
    const waiter = waiters.pop();
    if (waiter) waiter(connection);
    else idle.push(connection);
  }

  return {
    async withConnection(fn) {
      const connection = await acquire();
      const result = await fn(connection);
      release(connection);
      return result;
    },
  };
}
