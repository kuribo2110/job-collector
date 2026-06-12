import { describe, it, expect, beforeEach, vi } from 'vitest';
import { waitForRateLimit, resetRateLimiter } from '../../src/utils/rate-limiter.js';

describe('waitForRateLimit', () => {
  beforeEach(() => {
    resetRateLimiter();
    vi.useFakeTimers();
  });

  it('does not wait on first request to a domain', async () => {
    const start = Date.now();
    const promise = waitForRateLimit('example.com', 1000);
    await vi.runAllTimersAsync();
    await promise;
    // Should resolve immediately (no sleep needed)
    expect(Date.now() - start).toBeLessThan(100);
  });

  it('waits between consecutive requests to same domain', async () => {
    // First request — no wait
    await waitForRateLimit('example.com', 1000);

    // Second request — should wait
    const promise = waitForRateLimit('example.com', 1000);
    await vi.advanceTimersByTimeAsync(1000);
    await promise;
  });

  it('does not wait for different domains', async () => {
    await waitForRateLimit('domain-a.com', 1000);

    const start = Date.now();
    const promise = waitForRateLimit('domain-b.com', 1000);
    await vi.runAllTimersAsync();
    await promise;
    expect(Date.now() - start).toBeLessThan(100);
  });

  it('respects custom interval', async () => {
    await waitForRateLimit('example.com', 5000);

    const promise = waitForRateLimit('example.com', 5000);
    // Advance less than interval — should still be waiting
    await vi.advanceTimersByTimeAsync(3000);
    // Advance remaining
    await vi.advanceTimersByTimeAsync(2000);
    await promise;
  });
});

describe('resetRateLimiter', () => {
  beforeEach(() => {
    resetRateLimiter();
    vi.useFakeTimers();
  });

  it('clears all tracked domains', async () => {
    await waitForRateLimit('example.com', 1000);
    resetRateLimiter();

    // After reset, should not wait
    const start = Date.now();
    const promise = waitForRateLimit('example.com', 1000);
    await vi.runAllTimersAsync();
    await promise;
    expect(Date.now() - start).toBeLessThan(100);
  });
});
