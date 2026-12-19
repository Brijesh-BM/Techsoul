/**
 * Token bucket rate limiter with burst capacity and smooth refill.
 * options: capacity, refillPerSecond, now() (returns ms)
 */
export function createTokenBucket({ capacity, refillPerSecond, now = () => Date.now() }) {
  let tokens = capacity;
  let lastRefill = now();

  function refill() {
    const current = now();
    const elapsedSeconds = (current - lastRefill) / 1000;
    tokens = Math.min(capacity, tokens + elapsedSeconds * refillPerSecond);
    lastRefill = current;
  }

  return {
    tryConsume(cost = 1) {
      refill();
      if (tokens >= cost) {
        tokens -= cost;
        return true;
      }
      return false;
    },
    available() {
      refill();
      return tokens;
    },
  };
}
