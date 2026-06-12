import { isBlockedDomain } from '../config/blocked-domains.js';
import { CAREER_PATH_PATTERNS } from '../config/constants.js';

/**
 * Extract the domain from a URL string.
 * Returns null if the URL is invalid.
 */
export function extractDomain(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Normalize a URL by removing trailing slashes, fragments, and sorting query params.
 */
export function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    // Remove trailing slash from pathname (except root)
    if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
      parsed.pathname = parsed.pathname.slice(0, -1);
    }
    parsed.searchParams.sort();
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Check if a URL points to a career/jobs page based on path patterns.
 */
export function isCareerPath(url: string): boolean {
  try {
    const parsed = new URL(url);
    // Decode the pathname to handle Japanese characters (e.g., /採用情報)
    const path = decodeURIComponent(parsed.pathname).toLowerCase();

    return CAREER_PATH_PATTERNS.some(
      (pattern) => path === pattern || path.startsWith(pattern + '/'),
    );
  } catch {
    return false;
  }
}

/**
 * Check if a URL is safe to crawl (not blocked, valid HTTP/HTTPS).
 */
export function isCrawlable(url: string): boolean {
  try {
    const parsed = new URL(url);

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    const domain = parsed.hostname.toLowerCase();
    return !isBlockedDomain(domain);
  } catch {
    return false;
  }
}

/**
 * Build an absolute URL from a base URL and a relative path.
 */
export function resolveUrl(base: string, relative: string): string {
  try {
    return new URL(relative, base).toString();
  } catch {
    return relative;
  }
}
