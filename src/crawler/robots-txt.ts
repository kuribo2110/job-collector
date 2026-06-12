/**
 * robots.txt parser and checker.
 * Respects crawl policies for target domains.
 */

import { CRAWLER } from '../config/constants.js';
import { logger } from '../utils/logger.js';

interface RobotsRules {
  readonly disallowedPaths: readonly string[];
  readonly fetchedAt: number;
}

const cache = new Map<string, RobotsRules>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Check if a URL is allowed by the site's robots.txt.
 */
export async function isAllowedByRobots(url: string): Promise<boolean> {
  try {
    const parsed = new URL(url);
    const domain = parsed.hostname;
    const rules = await getRules(domain, parsed.origin);

    if (!rules) {
      // If we can't fetch robots.txt, assume allowed
      return true;
    }

    const path = parsed.pathname;
    return !rules.disallowedPaths.some(
      (disallowed) => path.startsWith(disallowed),
    );
  } catch {
    return true;
  }
}

async function getRules(
  domain: string,
  origin: string,
): Promise<RobotsRules | null> {
  const cached = cache.get(domain);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  try {
    const response = await fetch(`${origin}/robots.txt`, {
      headers: { 'User-Agent': CRAWLER.userAgent },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      // No robots.txt = everything allowed
      return null;
    }

    const text = await response.text();
    const rules = parseRobotsTxt(text);
    cache.set(domain, rules);
    return rules;
  } catch (error) {
    logger.debug('Failed to fetch robots.txt', { domain, error: String(error) });
    return null;
  }
}

/**
 * Parse robots.txt content and extract disallowed paths for our user agent.
 */
export function parseRobotsTxt(content: string): RobotsRules {
  const lines = content.split('\n').map((l) => l.trim());
  const disallowedPaths: string[] = [];

  let isRelevantSection = false;
  let hasSpecificSection = false;

  // First pass: check if there's a section specifically for us
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.startsWith('user-agent:')) {
      const agent = lower.slice('user-agent:'.length).trim();
      if (agent === 'job-collector' || agent === 'research-bot') {
        hasSpecificSection = true;
        break;
      }
    }
  }

  // Second pass: collect rules
  for (const line of lines) {
    // Skip comments
    if (line.startsWith('#') || line === '') continue;

    const lower = line.toLowerCase();

    if (lower.startsWith('user-agent:')) {
      const agent = lower.slice('user-agent:'.length).trim();

      if (hasSpecificSection) {
        isRelevantSection =
          agent === 'job-collector' || agent === 'research-bot';
      } else {
        isRelevantSection = agent === '*';
      }
      continue;
    }

    if (isRelevantSection && lower.startsWith('disallow:')) {
      const path = line.slice('disallow:'.length).trim().split('#')[0]?.trim();
      if (path) {
        disallowedPaths.push(path);
      }
    }
  }

  return {
    disallowedPaths,
    fetchedAt: Date.now(),
  };
}

/**
 * Clear the robots.txt cache (for testing).
 */
export function resetRobotsCache(): void {
  cache.clear();
}
