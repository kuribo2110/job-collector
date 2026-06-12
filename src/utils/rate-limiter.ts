/**
 * Token bucket rate limiter.
 * Ensures minimum delay between requests to the same domain.
 */

const lastRequestTime = new Map<string, number>();

/**
 * Wait until it's safe to make a request to the given domain.
 * Enforces minimum interval between requests.
 */
export async function waitForRateLimit(
  domain: string,
  minIntervalMs: number,
): Promise<void> {
  const now = Date.now();
  const lastTime = lastRequestTime.get(domain) ?? 0;
  const elapsed = now - lastTime;

  if (elapsed < minIntervalMs) {
    const waitTime = minIntervalMs - elapsed;
    await sleep(waitTime);
  }

  lastRequestTime.set(domain, Date.now());
}

/**
 * Reset rate limiter state (for testing).
 */
export function resetRateLimiter(): void {
  lastRequestTime.clear();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
