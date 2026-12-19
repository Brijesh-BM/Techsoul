/**
 * Minimal circuit breaker protecting a flaky downstream call.
 * options: failureThreshold (default 3), cooldownMs (default 1000), now() (returns ms)
 */
export function createCircuitBreaker({ failureThreshold = 3, cooldownMs = 1000, now = () => Date.now() } = {}) {
  let failures = 0;
  let state = "closed";
  let openedAt = 0;

  return {
    get state() {
      return state;
    },
    async execute(fn) {
      if (state === "open" && now() - openedAt < cooldownMs) {
        throw new Error("Circuit is open");
      }
      try {
        const result = await fn();
        failures = 0;
        state = "closed";
        return result;
      } catch (err) {
        failures++;
        if (failures >= failureThreshold) {
          state = "open";
          openedAt = now();
        }
        throw err;
      }
    },
  };
}
