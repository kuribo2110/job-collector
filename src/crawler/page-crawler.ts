/**
 * Page crawler using Playwright for JS-rendered pages.
 * Falls back to fetch for simple HTML pages.
 */

import { chromium, type Browser } from 'playwright-core';
import { CRAWLER, DEFAULT_PIPELINE_CONFIG } from '../config/constants.js';
import type { CrawlResult } from '../types/schema.js';
import { logger } from '../utils/logger.js';
import { withRetry } from '../utils/retry.js';
import { waitForRateLimit } from '../utils/rate-limiter.js';
import { extractDomain } from '../utils/url-utils.js';

let browser: Browser | null = null;

/**
 * Initialize the browser instance.
 * Call once at pipeline start, close at end.
 */
export async function initBrowser(): Promise<void> {
  if (browser) return;

  browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
}

/**
 * Close the browser instance.
 */
export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
  }
}

/**
 * Crawl a page and return its rendered HTML.
 * Uses Playwright for JS rendering with rate limiting.
 */
export async function crawlPage(
  url: string,
  rateLimitMs?: number,
): Promise<CrawlResult> {
  const domain = extractDomain(url);
  if (domain) {
    await waitForRateLimit(domain, rateLimitMs ?? DEFAULT_PIPELINE_CONFIG.rateLimitPerDomain);
  }

  const startTime = Date.now();

  try {
    const result = await withRetry(
      () => fetchWithPlaywright(url),
      { maxRetries: CRAWLER.maxRetries, baseDelayMs: CRAWLER.retryDelayMs },
    );
    return result;
  } catch (error) {
    const durationMs = Date.now() - startTime;
    logger.error('Crawl failed', { url, error: String(error), durationMs });
    return {
      url,
      html: '',
      statusCode: 0,
      durationMs,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function fetchWithPlaywright(url: string): Promise<CrawlResult> {
  if (!browser) {
    await initBrowser();
  }

  const startTime = Date.now();
  const page = await browser!.newPage({
    userAgent: CRAWLER.userAgent,
  });

  try {
    const response = await page.goto(url, {
      waitUntil: 'networkidle',
      timeout: CRAWLER.timeoutMs,
    });

    const statusCode = response?.status() ?? 0;
    const html = await page.content();
    const durationMs = Date.now() - startTime;

    logger.debug('Page crawled', { url, statusCode, durationMs });

    return { url, html, statusCode, durationMs, error: null };
  } finally {
    await page.close();
  }
}

/**
 * Simple fetch without JS rendering (for lightweight pages).
 */
export async function fetchSimple(url: string): Promise<CrawlResult> {
  const domain = extractDomain(url);
  if (domain) {
    await waitForRateLimit(domain, DEFAULT_PIPELINE_CONFIG.rateLimitPerDomain);
  }

  const startTime = Date.now();

  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': CRAWLER.userAgent },
      signal: AbortSignal.timeout(CRAWLER.timeoutMs),
    });

    const html = await response.text();
    const durationMs = Date.now() - startTime;

    return {
      url,
      html,
      statusCode: response.status,
      durationMs,
      error: null,
    };
  } catch (error) {
    const durationMs = Date.now() - startTime;
    return {
      url,
      html: '',
      statusCode: 0,
      durationMs,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
