import type { PipelineConfig } from '../types/schema.js';

/**
 * Default pipeline configuration.
 */
export const DEFAULT_PIPELINE_CONFIG: PipelineConfig = {
  maxCompaniesPerRun: 2,
  maxJobsPerCompany: 20,
  rateLimitPerDomain: 1000, // ms between requests to same domain
  geminiRateLimit: 7000, // ms between Gemini API calls (10 RPM limit → 7s interval)
  minAiScore: 0, // store all, filter in sheet
};

/**
 * Sheet names in the Google Spreadsheet.
 */
export const SHEET_NAMES = {
  companies: '企業リスト',
  jobs: '求人一覧',
} as const;

/**
 * Crawler settings.
 */
export const CRAWLER = {
  userAgent: 'Mozilla/5.0 (compatible; job-collector/0.1; research-bot)',
  timeoutMs: 30_000,
  maxRetries: 2,
  retryDelayMs: 2000,
} as const;

/**
 * Link text patterns that indicate a career/recruitment page.
 * Used to find career links on homepage.
 */
export const CAREER_LINK_TEXT_PATTERNS: readonly RegExp[] = [
  /採用/,
  /リクルート/,
  /recruit/i,
  /career/i,
  /hiring/i,
  /join\s*(us)?/i,
  /jobs?$/i,
  /仲間を?募集/,
  /一緒に働/,
  /チームに参加/,
  /人材募集/,
  /求人/,
  /エントリー/,
  /働く/,
  /パートナー.*募集/,
];

/**
 * URL path patterns that indicate a career page.
 * Used both for link href matching and direct path probing.
 */
export const CAREER_PATH_PATTERNS: readonly string[] = [
  '/careers',
  '/career',
  '/jobs',
  '/job',
  '/recruit',
  '/recruiting',
  '/recruitment',
  '/hire',
  '/hiring',
  '/join',
  '/join-us',
  '/about/careers',
  '/company/recruit',
  '/recruit/engineer',
  '/careers/engineer',
  '/採用情報',
  '/recruit/freelance',
  '/partner',
  '/engineer',
  '/open-positions',
];

/**
 * URL href patterns (regex) that suggest a career-related link.
 */
export const CAREER_HREF_PATTERNS: readonly RegExp[] = [
  /\/recruit/i,
  /\/career/i,
  /\/jobs?/i,
  /\/hiring/i,
  /\/join/i,
  /\/open-?positions/i,
  /\/engineer/i,
  /\/partner/i,
];

/**
 * External ATS domains that are NOT job platforms (no margin).
 * Companies use these to host their own career pages.
 * These should be crawled, not blocked.
 */
export const ALLOWED_ATS_DOMAINS: ReadonlySet<string> = new Set([
  'herp.careers',
  'hrmos.co',
  'open.talentio.com',
  'boards.greenhouse.io',
  'jobs.lever.co',
  'apply.workable.com',
  'notion.site',
  'ashbyhq.com',
]);

/**
 * Keywords that indicate a contract/freelance position.
 * Search for these in page text to detect relevant postings.
 */
export const CONTRACT_KEYWORDS: readonly string[] = [
  '業務委託',
  'フリーランス',
  '準委任',
  '請負',
  '外部委託',
  '外部パートナー',
  'パートナー募集',
  '協力会社',
  '副業',
  '複業',
  '副業OK',
  '副業可',
  'スポット',
  '業務委任',
];

/**
 * Keywords that indicate JS/TS relevance.
 */
export const TECH_KEYWORDS: readonly string[] = [
  'JavaScript',
  'TypeScript',
  'React',
  'Next.js',
  'Vue.js',
  'Nuxt',
  'Node.js',
  'Express',
  'NestJS',
  'Angular',
  'Svelte',
  'Deno',
  'Bun',
  'フロントエンド',
  'バックエンド',
  'フルスタック',
];
