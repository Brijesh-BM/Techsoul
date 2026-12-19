export class Cache {
  constructor({ max, ttlMs, now = Date.now }) {
    this.max = max;
    this.ttlMs = ttlMs;
    this.now = now;
    this.entries = new Map();
  }

  get(key) {
    const entry = this.entries.get(key);
    if (!entry || !entry.value) return undefined;
    if (this.now() > entry.expires) return undefined;
    return entry.value;
  }

  set(key, value) {
    if (this.entries.size >= this.max) this.entries.delete(this.entries.keys().next().value);
    this.entries.set(key, { value, expires: this.now() + this.ttlMs });
  }

  /** Returns the cached value, or calls `load(key)` once and caches the result. */
  async getOrLoad(key, load) {
    const cached = this.get(key);
    if (cached) return cached;
    const value = await load(key);
    this.set(key, value);
    return value;
  }

  get size() {
    return this.entries.size;
  }
}
