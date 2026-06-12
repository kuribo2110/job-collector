/**
 * Recursive page scanner with Gemini-based job detection and extraction.
 *
 * Logic:
 * 1. Open a page
 * 2. Ask Gemini: "Is this a job page?" + extract if yes (single API call)
 * 3. Find links whose text matches "dive keywords" → queue them
 * 4. Follow queued links (go deeper), repeating from step 1
 *
 * Constraints:
 * - Same domain only (+ ATS allow-list)
 * - Never visit the same URL twice
 * - Max pages per company: 20
 */

import * as cheerio from 'cheerio';
import { DIVE_KEYWORDS } from './dictionaries.js';
import { ALLOWED_ATS_DOMAINS } from '../config/constants.js';
import { isBlockedDomain } from '../config/blocked-domains.js';
import { crawlPage } from './page-crawler.js';
import { resolveUrl, extractDomain } from '../utils/url-utils.js';
import { logger } from '../utils/logger.js';
import { generateJson } from '../enrichment/gemini-client.js';
import { batchAddJobs, type JobRecord } from '../storage/jobs-sheet.js';

const MAX_PAGES_PER_COMPANY = 20;

export interface RecursiveScanOptions {
  readonly companyName: string;
  readonly companyUrl: string;
  readonly maxPages?: number;
}

export interface RecursiveScanOutput {
  readonly pagesVisited: number;
  readonly jobPagesFound: number;
  readonly jobsExtracted: number;
  readonly jobsSaved: number;
}

interface GeminiDetectAndExtract {
  is_job_page: boolean;
  title?: string;
  contract_type?: string;
  tech_stack?: string[];
  compensation?: string;
  work_style?: string;
  score?: number;
  summary?: string;
}

/**
 * Recursively scan a company's website, find job pages, and extract job info.
 */
export async function recursiveScan(options: RecursiveScanOptions): Promise<RecursiveScanOutput> {
  const {
    companyName,
    companyUrl,
    maxPages = MAX_PAGES_PER_COMPANY,
  } = options;

  const visited = new Set<string>();
  const baseDomain = extractDomain(companyUrl);
  const today = new Date().toISOString().split('T')[0]!;
  const extractedJobs: JobRecord[] = [];

  let pagesVisited = 0;
  let jobPagesFound = 0;

  async function dive(url: string): Promise<void> {
    if (pagesVisited >= maxPages) return;

    const normalizedUrl = normalizeForDedup(url);
    if (visited.has(normalizedUrl)) return;
    visited.add(normalizedUrl);

    const crawlResult = await crawlPage(url);
    if (crawlResult.error || crawlResult.statusCode >= 400) {
      logger.debug('Skipping failed page', { url, status: crawlResult.statusCode });
      return;
    }

    pagesVisited++;
    const html = crawlResult.html;
    const pageText = extractVisibleText(html);

    // Ask Gemini: is this a job page? If so, extract structured data.
    const extraction = await detectAndExtractJob(pageText, url, companyName, today);

    if (extraction) {
      jobPagesFound++;
      extractedJobs.push(extraction);
      logger.info('Job extracted', { url, title: extraction.title });
    }

    // Find links to dive into
    const linksToFollow = findDiveLinks(html, url, baseDomain!);

    for (const link of linksToFollow) {
      if (pagesVisited >= maxPages) break;
      await dive(link);
    }
  }

  logger.info('Starting recursive scan', { companyName, companyUrl });
  await dive(companyUrl);

  const jobsSaved = await batchAddJobs(extractedJobs);

  const output: RecursiveScanOutput = {
    pagesVisited,
    jobPagesFound,
    jobsExtracted: extractedJobs.length,
    jobsSaved,
  };

  logger.info('Recursive scan complete', { companyName, ...output });
  return output;
}

/**
 * Combined detection + extraction via Gemini.
 * Single API call: determines if page is a job posting AND extracts data if yes.
 * Returns null if not a job page or on API failure.
 */
async function detectAndExtractJob(
  pageText: string,
  url: string,
  companyName: string,
  today: string,
): Promise<JobRecord | null> {
  const truncated = pageText.slice(0, 3000);

  const prompt = buildDetectionPrompt(truncated);
  const result = await generateJson<GeminiDetectAndExtract>(prompt);

  if (!result || !result.is_job_page) {
    return null;
  }

  return {
    companyName,
    jobUrl: url,
    title: result.title || '(タイトル不明)',
    contractType: result.contract_type || '不明',
    techStack: (result.tech_stack || []).join(', '),
    compensation: result.compensation || '',
    workStyle: result.work_style || '不明',
    aiScore: Math.max(0, Math.min(100, result.score || 0)),
    aiSummary: result.summary || '',
    discoveredAt: today,
  };
}

function buildDetectionPrompt(pageText: string): string {
  return [
    '以下はWebページのテキストです。このページが「求人ページ」（特定のポジションの募集詳細）かどうか判定し、JSON形式で回答してください。',
    '',
    '求人ページとは: 特定の職種・ポジションの募集要項が書かれたページ。業務内容、応募資格、勤務条件などが記載されている。',
    '求人ページではないもの: 会社概要、採用トップページ（求人一覧）、ブログ記事、イベント告知、カルチャーページ。',
    '',
    '# ページテキスト',
    pageText,
    '',
    '# 出力形式',
    '求人ページでない場合:',
    '{"is_job_page": false}',
    '',
    '求人ページの場合:',
    '{',
    '  "is_job_page": true,',
    '  "title": "求人タイトル（ポジション名）",',
    '  "contract_type": "正社員 or 業務委託 or 準委任 or 請負 or 副業 or 不明",',
    '  "tech_stack": ["使用技術1", "使用技術2"],',
    '  "compensation": "報酬・給与情報（記載があれば）",',
    '  "work_style": "リモート or オンサイト or ハイブリッド or 不明",',
    '  "score": "0-100（フリーランスJS/TSエンジニアにとっての魅力度。業務委託+リモート+高単価+JS/TS関連なら高得点）",',
    '  "summary": "2文以内の日本語要約"',
    '}',
  ].join('\n');
}

/**
 * Find links on the page whose text matches dive keywords.
 */
function findDiveLinks(html: string, baseUrl: string, baseDomain: string): string[] {
  const $ = cheerio.load(html);
  const links: string[] = [];
  const seen = new Set<string>();

  $('a[href]').each((_, el) => {
    const $el = $(el);
    const href = $el.attr('href') ?? '';
    if (!href || href === '#' || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;

    const url = resolveUrl(baseUrl, href);
    const normalized = normalizeForDedup(url);
    if (seen.has(normalized)) return;

    const linkDomain = extractDomain(url);
    if (!linkDomain) return;

    const isSameDomain = linkDomain === baseDomain || linkDomain.endsWith(`.${baseDomain}`);
    const isAllowedAts = isAllowedAtsDomain(linkDomain);
    if (!isSameDomain && !isAllowedAts) return;
    if (isBlockedDomain(linkDomain)) return;

    const linkText = $el.text().trim().toLowerCase();
    const ariaLabel = ($el.attr('aria-label') ?? '').toLowerCase();
    const titleAttr = ($el.attr('title') ?? '').toLowerCase();
    const combinedText = `${linkText} ${ariaLabel} ${titleAttr}`;

    const shouldDive = DIVE_KEYWORDS.some((kw) => combinedText.includes(kw.toLowerCase()));

    if (shouldDive) {
      seen.add(normalized);
      links.push(url);
    }
  });

  return links;
}

function isAllowedAtsDomain(domain: string): boolean {
  for (const ats of ALLOWED_ATS_DOMAINS) {
    if (domain === ats || domain.endsWith(`.${ats}`)) return true;
  }
  return false;
}

function normalizeForDedup(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
      parsed.pathname = parsed.pathname.slice(0, -1);
    }
    parsed.searchParams.sort();
    return parsed.toString().toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}

function extractVisibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}
