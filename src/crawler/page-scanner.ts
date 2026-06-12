/**
 * Page scanner — searches rendered page text for keywords.
 * Core logic: open page → check if "正社員" or "業務委託" exists in text.
 */

import { CONTRACT_KEYWORDS } from '../config/constants.js';
import { logger } from '../utils/logger.js';

const FULLTIME_KEYWORDS = ['正社員', '正社員募集', '新卒採用', '中途採用'];

export interface PageScanResult {
  readonly url: string;
  readonly hasFulltime: boolean;
  readonly hasContract: boolean;
  readonly contractKeywordsFound: readonly string[];
  readonly fulltimeKeywordsFound: readonly string[];
  readonly contractContext: string; // surrounding text for contract keywords
}

/**
 * Scan a page's rendered text for employment keywords.
 * Works on any HTML regardless of structure (SPA, SSR, static).
 */
export function scanPageForKeywords(html: string, url: string): PageScanResult {
  // Extract visible text from HTML (strip tags)
  const text = extractVisibleText(html);

  // Search for 正社員
  const fulltimeKeywordsFound = FULLTIME_KEYWORDS.filter((kw) => text.includes(kw));
  const hasFulltime = fulltimeKeywordsFound.length > 0;

  // Search for 業務委託 and related keywords
  const contractKeywordsFound = CONTRACT_KEYWORDS.filter((kw) => text.includes(kw));
  const hasContract = contractKeywordsFound.length > 0;

  // Extract context around first contract keyword match
  let contractContext = '';
  if (hasContract) {
    const firstKeyword = contractKeywordsFound[0]!;
    const idx = text.indexOf(firstKeyword);
    const start = Math.max(0, idx - 100);
    const end = Math.min(text.length, idx + firstKeyword.length + 200);
    contractContext = text.slice(start, end).replace(/\s+/g, ' ').trim();
  }

  logger.debug('Page scanned', {
    url,
    hasFulltime,
    hasContract,
    contractKeywords: contractKeywordsFound,
  });

  return {
    url,
    hasFulltime,
    hasContract,
    contractKeywordsFound,
    fulltimeKeywordsFound,
    contractContext,
  };
}

/**
 * Extract visible text from HTML, removing scripts, styles, and tags.
 */
function extractVisibleText(html: string): string {
  return html
    // Remove script and style content
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    // Remove HTML tags
    .replace(/<[^>]+>/g, ' ')
    // Decode common entities
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim();
}
