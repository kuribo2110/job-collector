/**
 * Extract job postings from career pages.
 *
 * Strategy:
 * 1. Open career page with Playwright
 * 2. Search for contract keywords ("業務委託", "フリーランス" etc.) in rendered text
 * 3. If found, extract the surrounding context and any links nearby
 * 4. Also try JSON-LD and HTML pattern extraction for well-structured pages
 * 5. Follow child links (1 level deep) to find individual job pages
 */

import * as cheerio from 'cheerio';
import { CONTRACT_KEYWORDS, TECH_KEYWORDS, CAREER_HREF_PATTERNS } from '../config/constants.js';
import { resolveUrl, extractDomain } from '../utils/url-utils.js';
import { isBlockedDomain } from '../config/blocked-domains.js';

export interface RawJobPosting {
  readonly title: string;
  readonly url: string;
  readonly description: string;
  readonly isContract: boolean;
  readonly isTechRelevant: boolean;
}

/**
 * Extract job postings from a career page HTML.
 * Combines multiple strategies for maximum coverage.
 */
export function extractJobs(html: string, baseUrl: string): RawJobPosting[] {
  const $ = cheerio.load(html);
  const jobs: RawJobPosting[] = [];

  // Strategy 1: JSON-LD structured data
  const jsonLdJobs = extractFromJsonLd($, baseUrl);
  jobs.push(...jsonLdJobs);

  // Strategy 2: HTML element pattern matching
  const htmlJobs = extractFromHtmlElements($, baseUrl);
  jobs.push(...htmlJobs);

  // Strategy 3: Text-based keyword detection with context
  const textJobs = extractFromTextSearch($, baseUrl);
  jobs.push(...textJobs);

  // Deduplicate by URL
  const seen = new Set<string>();
  return jobs.filter((job) => {
    if (seen.has(job.url)) return false;
    seen.add(job.url);
    return true;
  });
}

/**
 * Find child page links that might contain individual job postings.
 * Returns URLs to crawl one level deeper.
 */
export function findChildJobLinks(html: string, baseUrl: string): string[] {
  const $ = cheerio.load(html);
  const links: string[] = [];
  const seen = new Set<string>();
  const baseDomain = extractDomain(baseUrl);

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') ?? '';
    if (!href || href === '#') return;

    const url = resolveUrl(baseUrl, href);
    if (seen.has(url)) return;

    const linkDomain = extractDomain(url);
    if (!linkDomain) return;

    // Only follow same-domain links or allowed ATS
    if (linkDomain !== baseDomain && !linkDomain.endsWith(`.${baseDomain}`)) return;
    if (isBlockedDomain(linkDomain)) return;

    // Check if the link looks like a job detail page
    const isJobDetailPath = CAREER_HREF_PATTERNS.some((p) => p.test(href));
    const hasIdInPath = /\/\d+|\/[a-f0-9-]{8,}/.test(href); // numeric or UUID-like ID
    const hasSlugPath = /\/(engineer|developer|frontend|backend|fullstack)/i.test(href);

    if (isJobDetailPath || hasIdInPath || hasSlugPath) {
      seen.add(url);
      links.push(url);
    }
  });

  return links.slice(0, 20); // Limit to prevent excessive crawling
}

/**
 * Search page text for contract keywords and extract surrounding context.
 * This is the most reliable approach for diverse page structures.
 */
function extractFromTextSearch(
  $: cheerio.CheerioAPI,
  baseUrl: string,
): RawJobPosting[] {
  const jobs: RawJobPosting[] = [];
  const pageText = $('body').text();
  const processedContexts = new Set<string>();

  for (const keyword of CONTRACT_KEYWORDS) {
    let searchStart = 0;
    let idx = pageText.indexOf(keyword, searchStart);

    while (idx !== -1) {
      // Extract surrounding context (200 chars before, 300 chars after)
      const contextStart = Math.max(0, idx - 200);
      const contextEnd = Math.min(pageText.length, idx + keyword.length + 300);
      const context = pageText.slice(contextStart, contextEnd).trim();

      // Avoid duplicate contexts (overlapping regions)
      const contextKey = context.slice(0, 50);
      if (processedContexts.has(contextKey)) {
        searchStart = idx + keyword.length;
        idx = pageText.indexOf(keyword, searchStart);
        continue;
      }
      processedContexts.add(contextKey);

      const isTechRelevant = containsTechKeyword(context);

      if (isTechRelevant) {
        // Try to find the closest link in this region
        const nearbyUrl = findNearestLink($, keyword, baseUrl);

        jobs.push({
          title: extractTitleFromContext(context, keyword),
          url: nearbyUrl ?? baseUrl,
          description: context.replace(/\s+/g, ' ').slice(0, 500),
          isContract: true,
          isTechRelevant: true,
        });
      }

      searchStart = idx + keyword.length;
      idx = pageText.indexOf(keyword, searchStart);
    }
  }

  return jobs;
}

/**
 * Find the nearest link element to a keyword occurrence.
 */
function findNearestLink(
  $: cheerio.CheerioAPI,
  keyword: string,
  baseUrl: string,
): string | null {
  // Find elements containing the keyword
  const elements = $(`*:contains("${keyword}")`).filter((_, el) => {
    const $el = $(el);
    // Only consider leaf-ish elements (not body, html, etc.)
    return $el.children().length < 10;
  });

  for (let i = elements.length - 1; i >= 0; i--) {
    const $el = $(elements[i]!);

    // Check if this element or nearby elements have a link
    const $link = $el.find('a[href]').first();
    if ($link.length > 0) {
      const href = $link.attr('href') ?? '';
      if (href && href !== '#') {
        return resolveUrl(baseUrl, href);
      }
    }

    // Check parent for a link
    const $parentLink = $el.closest('a[href]');
    if ($parentLink.length > 0) {
      const href = $parentLink.attr('href') ?? '';
      if (href && href !== '#') {
        return resolveUrl(baseUrl, href);
      }
    }

    // Check siblings
    const $siblingLink = $el.parent().find('a[href]').first();
    if ($siblingLink.length > 0) {
      const href = $siblingLink.attr('href') ?? '';
      if (href && href !== '#') {
        return resolveUrl(baseUrl, href);
      }
    }
  }

  return null;
}

/**
 * Extract a title-like string from the context around a keyword.
 */
function extractTitleFromContext(context: string, keyword: string): string {
  // Look for a title pattern: text before/after the keyword that looks like a job title
  const lines = context.split(/[\n\r]+/).map((l) => l.trim()).filter((l) => l.length > 0);

  // Find the line containing the keyword
  const keywordLine = lines.find((l) => l.includes(keyword));
  if (keywordLine && keywordLine.length < 100) {
    return keywordLine;
  }

  // Use the keyword with some surrounding text
  const idx = context.indexOf(keyword);
  const start = context.lastIndexOf('\n', idx);
  const end = context.indexOf('\n', idx + keyword.length);
  const line = context.slice(start === -1 ? 0 : start, end === -1 ? undefined : end).trim();

  return line.length > 100 ? line.slice(0, 100) : line;
}

/**
 * Extract jobs from JSON-LD structured data (Schema.org JobPosting).
 */
function extractFromJsonLd(
  $: cheerio.CheerioAPI,
  baseUrl: string,
): RawJobPosting[] {
  const jobs: RawJobPosting[] = [];

  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const text = $(el).text();
      const data = JSON.parse(text) as Record<string, unknown>;
      const items = Array.isArray(data) ? data : [data];

      for (const item of items) {
        if (
          item['@type'] === 'JobPosting' ||
          (item['@graph'] && Array.isArray(item['@graph']))
        ) {
          const postings = item['@type'] === 'JobPosting'
            ? [item]
            : (item['@graph'] as Record<string, unknown>[]).filter(
                (g) => g['@type'] === 'JobPosting',
              );

          for (const posting of postings) {
            const title = String(posting['title'] ?? posting['name'] ?? '');
            const description = String(posting['description'] ?? '');
            const url = String(posting['url'] ?? baseUrl);

            jobs.push({
              title,
              url: resolveUrl(baseUrl, url),
              description: stripHtml(description),
              isContract: containsContractKeyword(title + ' ' + description),
              isTechRelevant: containsTechKeyword(title + ' ' + description),
            });
          }
        }
      }
    } catch {
      // Invalid JSON-LD, skip
    }
  });

  return jobs;
}

/**
 * Extract jobs from HTML elements with job-related patterns.
 */
function extractFromHtmlElements(
  $: cheerio.CheerioAPI,
  baseUrl: string,
): RawJobPosting[] {
  const jobs: RawJobPosting[] = [];
  const processedUrls = new Set<string>();

  // Elements with job-related class/id names
  const selectors = [
    '[class*="job"]',
    '[class*="career"]',
    '[class*="recruit"]',
    '[class*="position"]',
    '[class*="vacancy"]',
    '[class*="opening"]',
    '[id*="job"]',
    '[id*="career"]',
    '[id*="recruit"]',
    'article',
    '.listing',
    '.post',
  ];

  for (const selector of selectors) {
    $(selector).each((_, el) => {
      const $el = $(el);

      const $link = $el.find('a[href]').first();
      const href = $link.attr('href') ?? '';
      const url = href ? resolveUrl(baseUrl, href) : baseUrl;

      if (processedUrls.has(url)) return;

      const title =
        $el.find('h1, h2, h3, h4, .title, [class*="title"]').first().text().trim() ||
        $link.text().trim() ||
        $el.find('a').first().text().trim();

      if (!title || title.length < 3) return;

      const description = $el.text().trim().slice(0, 1000);
      const fullText = title + ' ' + description;
      const isContract = containsContractKeyword(fullText);
      const isTechRelevant = containsTechKeyword(fullText);

      if (isContract || isTechRelevant) {
        processedUrls.add(url);
        jobs.push({ title, url, description, isContract, isTechRelevant });
      }
    });
  }

  // All links that look like job detail pages
  $('a[href]').each((_, el) => {
    const $el = $(el);
    const href = $el.attr('href') ?? '';
    if (!href) return;

    const url = resolveUrl(baseUrl, href);
    if (processedUrls.has(url)) return;

    try {
      const parsedUrl = new URL(url);
      const parsedBase = new URL(baseUrl);
      if (parsedUrl.hostname !== parsedBase.hostname) return;
    } catch {
      return;
    }

    const jobPathPattern = /\/(jobs?|careers?|recruit|positions?|openings?)\//i;
    if (!jobPathPattern.test(href)) return;

    const text = $el.text().trim();
    if (!text || text.length < 5 || text.length > 200) return;

    const parentText = $el.parent().text().trim().slice(0, 500);
    const fullText = text + ' ' + parentText;
    const isContract = containsContractKeyword(fullText);
    const isTechRelevant = containsTechKeyword(fullText);

    if (isContract || isTechRelevant) {
      processedUrls.add(url);
      jobs.push({
        title: text,
        url,
        description: parentText.slice(0, 1000),
        isContract,
        isTechRelevant,
      });
    }
  });

  return jobs;
}

/**
 * Check if text contains contract/freelance keywords.
 */
export function containsContractKeyword(text: string): boolean {
  return CONTRACT_KEYWORDS.some((keyword) => text.includes(keyword));
}

/**
 * Check if text contains JS/TS tech keywords.
 */
export function containsTechKeyword(text: string): boolean {
  const lower = text.toLowerCase();
  return TECH_KEYWORDS.some((keyword) => lower.includes(keyword.toLowerCase()));
}

/**
 * Strip HTML tags from a string.
 */
function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
