/**
 * Find career/recruitment pages for a given company.
 * Uses multiple strategies to maximize coverage:
 * 1. Scan all links on homepage for career-related text/href
 * 2. Try common career paths directly
 * 3. Follow links to allowed external ATS domains
 */

import {
  CAREER_LINK_TEXT_PATTERNS,
  CAREER_PATH_PATTERNS,
  CAREER_HREF_PATTERNS,
  ALLOWED_ATS_DOMAINS,
} from '../config/constants.js';
import { logger } from '../utils/logger.js';
import { crawlPage } from './page-crawler.js';
import { resolveUrl, extractDomain } from '../utils/url-utils.js';
import { isBlockedDomain } from '../config/blocked-domains.js';
import * as cheerio from 'cheerio';

export interface CareerPageResult {
  readonly url: string;
  readonly source: 'link-text' | 'link-href' | 'direct-path' | 'ats-external';
}

/**
 * Find all career-related page URLs for a company.
 * Returns multiple URLs (the company may have several career pages).
 */
export async function findCareerPages(companyUrl: string): Promise<CareerPageResult[]> {
  const results: CareerPageResult[] = [];
  const seenUrls = new Set<string>();

  // Strategy 1: Crawl homepage and scan links
  const homepageResult = await crawlPage(companyUrl);
  if (!homepageResult.error && homepageResult.statusCode < 400) {
    const linkResults = extractCareerLinks(homepageResult.html, companyUrl);
    for (const r of linkResults) {
      if (!seenUrls.has(r.url)) {
        seenUrls.add(r.url);
        results.push(r);
      }
    }
  }

  // Strategy 2: Try common direct paths (only if homepage scan found nothing)
  if (results.length === 0) {
    const directResult = await tryDirectPaths(companyUrl);
    if (directResult && !seenUrls.has(directResult.url)) {
      seenUrls.add(directResult.url);
      results.push(directResult);
    }
  }

  logger.info('Career pages found', {
    companyUrl,
    count: results.length,
    urls: results.map((r) => r.url),
  });

  return results;
}

/**
 * Legacy single-result API for backward compatibility.
 */
export async function findCareerPage(companyUrl: string): Promise<string | null> {
  const results = await findCareerPages(companyUrl);
  return results[0]?.url ?? null;
}

/**
 * Extract career-related links from a page's HTML.
 */
function extractCareerLinks(html: string, baseUrl: string): CareerPageResult[] {
  const $ = cheerio.load(html);
  const results: CareerPageResult[] = [];
  const seenUrls = new Set<string>();
  const baseDomain = extractDomain(baseUrl);

  $('a[href]').each((_, el) => {
    const $el = $(el);
    const href = $el.attr('href') ?? '';
    if (!href || href === '#' || href.startsWith('mailto:') || href.startsWith('tel:')) return;

    const url = resolveUrl(baseUrl, href);
    if (seenUrls.has(url)) return;

    const linkDomain = extractDomain(url);
    if (!linkDomain) return;

    // Check if it's an allowed domain (same domain or allowed ATS)
    const isSameDomain = linkDomain === baseDomain || linkDomain.endsWith(`.${baseDomain}`);
    const isAllowedAts = isAllowedAtsDomain(linkDomain);

    if (!isSameDomain && !isAllowedAts) return;
    if (isBlockedDomain(linkDomain)) return;

    const text = $el.text().trim();
    const ariaLabel = $el.attr('aria-label') ?? '';
    const title = $el.attr('title') ?? '';
    const searchableText = `${text} ${ariaLabel} ${title}`;

    // Check link text for career keywords
    const textMatch = CAREER_LINK_TEXT_PATTERNS.some((p) => p.test(searchableText));
    if (textMatch) {
      seenUrls.add(url);
      results.push({ url, source: isAllowedAts ? 'ats-external' : 'link-text' });
      return;
    }

    // Check href path for career patterns
    const hrefMatch = CAREER_HREF_PATTERNS.some((p) => p.test(href));
    if (hrefMatch) {
      seenUrls.add(url);
      results.push({ url, source: isAllowedAts ? 'ats-external' : 'link-href' });
    }
  });

  return results;
}

/**
 * Try common career page paths directly.
 */
async function tryDirectPaths(companyUrl: string): Promise<CareerPageResult | null> {
  for (const path of CAREER_PATH_PATTERNS) {
    const url = resolveUrl(companyUrl, path);

    try {
      const response = await fetch(url, {
        method: 'HEAD',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; job-collector/0.1)' },
        signal: AbortSignal.timeout(5000),
        redirect: 'follow',
      });

      if (response.ok) {
        logger.debug('Found career page via direct path', { url });
        return { url, source: 'direct-path' };
      }
    } catch {
      continue;
    }
  }

  return null;
}

/**
 * Check if a domain is an allowed ATS platform.
 */
function isAllowedAtsDomain(domain: string): boolean {
  for (const ats of ALLOWED_ATS_DOMAINS) {
    if (domain === ats || domain.endsWith(`.${ats}`)) {
      return true;
    }
  }
  return false;
}
