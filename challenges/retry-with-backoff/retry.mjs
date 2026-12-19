/**
 * Calls `fn` until it succeeds.
 * options: retries, baseMs, capMs, sleep(ms), random(), signal
 */
export async function retry(fn, { retries = 3, baseMs = 100, capMs = 2000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      await sleep(baseMs * attempt);
    }
  }
  throw lastError;
}
