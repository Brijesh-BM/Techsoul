export class RateLimiter {
  constructor({ limit, windowMs, now = Date.now }) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
    this.windows = new Map();
  }

  allow(key) {
    const window = Math.floor(this.now() / this.windowMs);
    const current = this.windows.get(key);
    if (!current || current.window !== window) {
      this.windows.set(key, { window, count: 1 });
      return true;
    }
    current.count++;
    return current.count <= this.limit;
  }

  /** Number of keys held in memory. */
  size() {
    return this.windows.size;
  }
}
