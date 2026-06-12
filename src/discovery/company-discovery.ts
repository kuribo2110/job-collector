/**
 * Company discovery via web search.
 * Finds new companies hiring freelance JS/TS engineers in Japan.
 */

import { getEnv } from '../config/env.js';
import { isBlockedDomain } from '../config/blocked-domains.js';
import { logger } from '../utils/logger.js';
import { extractDomain } from '../utils/url-utils.js';

export interface DiscoveredCompany {
  readonly companyName: string;
  readonly companyUrl: string;
  readonly source: string;
}

const SEARCH_QUERIES = [
  '"業務委託" "TypeScript" エンジニア 募集',
  '"フリーランス" "React" エンジニア 採用',
  '"業務委託" "JavaScript" 開発 パートナー',
  '"フリーランス" "Node.js" エンジニア 募集',
  '"業務委託" "Next.js" フロントエンド',
  '"外部パートナー" "TypeScript" 開発',
];

/**
 * Discover new companies using Google Custom Search API.
 * Rotates through search queries (one per run to stay within free tier).
 */
export async function discoverCompanies(
  dayOfYear?: number,
): Promise<DiscoveredCompany[]> {
  const env = getEnv();

  if (!env.GOOGLE_SEARCH_API_KEY || !env.GOOGLE_SEARCH_ENGINE_ID) {
    logger.warn('Google Search API not configured, skipping discovery');
    return [];
  }

  // Rotate queries by day to cover all variations
  const day = dayOfYear ?? Math.floor(Date.now() / 86_400_000);
  const queryIndex = day % SEARCH_QUERIES.length;
  const query = SEARCH_QUERIES[queryIndex]!;

  logger.info('Running company discovery', { query, queryIndex });

  try {
    const results = await searchGoogle(query, env.GOOGLE_SEARCH_API_KEY, env.GOOGLE_SEARCH_ENGINE_ID);
    return results;
  } catch (error) {
    logger.error('Company discovery failed', { error: String(error) });
    return [];
  }
}

async function searchGoogle(
  query: string,
  apiKey: string,
  engineId: string,
): Promise<DiscoveredCompany[]> {
  const url = new URL('https://www.googleapis.com/customsearch/v1');
  url.searchParams.set('key', apiKey);
  url.searchParams.set('cx', engineId);
  url.searchParams.set('q', query);
  url.searchParams.set('num', '10');
  url.searchParams.set('gl', 'jp');
  url.searchParams.set('lr', 'lang_ja');

  const response = await fetch(url.toString(), {
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Google Search API error: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as {
    items?: Array<{
      title: string;
      link: string;
      displayLink: string;
    }>;
  };

  if (!data.items) return [];

  const companies: DiscoveredCompany[] = [];
  const seenDomains = new Set<string>();

  for (const item of data.items) {
    const domain = extractDomain(item.link);
    if (!domain) continue;

    // Skip blocked domains
    if (isBlockedDomain(domain)) continue;

    // Skip already-seen domains in this batch
    const baseDomain = getBaseDomain(domain);
    if (seenDomains.has(baseDomain)) continue;
    seenDomains.add(baseDomain);

    // Extract company name from title (remove common suffixes)
    const companyName = cleanCompanyName(item.title);

    companies.push({
      companyName,
      companyUrl: `https://${item.displayLink}`,
      source: 'google-search',
    });
  }

  logger.info('Discovery results', {
    totalResults: data.items.length,
    validCompanies: companies.length,
  });

  return companies;
}

/**
 * Get the base domain (e.g., "careers.example.co.jp" → "example.co.jp").
 */
function getBaseDomain(domain: string): string {
  const parts = domain.split('.');
  // Handle .co.jp, .or.jp, etc.
  if (parts.length >= 3 && parts[parts.length - 2] === 'co') {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

/**
 * Clean up a company name from search result titles.
 */
function cleanCompanyName(title: string): string {
  return title
    .replace(/[\s]*[-|–—][\s]*.+$/, '') // Remove " - subtitle"
    .replace(/株式会社|合同会社|有限会社/g, '')
    .replace(/の?採用情報.*$/, '')
    .replace(/の?求人.*$/, '')
    .replace(/エンジニア.*募集.*$/, '')
    .replace(/【.*】/g, '')
    .trim();
}
