/**
 * Job postings operations on Google Sheets.
 */

import { SHEET_NAMES } from '../config/constants.js';
import { normalizeUrl } from '../utils/url-utils.js';
import { getRows, appendRows } from './sheets-client.js';

const HEADERS = [
  '企業名',
  '求人URL',
  'タイトル',
  '契約形態',
  '技術スタック',
  '報酬情報',
  '勤務形態',
  'AIスコア',
  'AI要約',
  '発見日',
];

export interface JobRecord {
  readonly companyName: string;
  readonly jobUrl: string;
  readonly title: string;
  readonly contractType: string;
  readonly techStack: string;
  readonly compensation: string;
  readonly workStyle: string;
  readonly aiScore: number;
  readonly aiSummary: string;
  readonly discoveredAt: string;
}

/**
 * Get all existing job URLs for deduplication.
 */
export async function getExistingJobUrls(): Promise<Set<string>> {
  const rows = await getRows(SHEET_NAMES.jobs);
  const urls = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const url = rows[i]?.[1]; // 求人URL column
    if (url) {
      urls.add(normalizeUrl(url));
    }
  }

  return urls;
}

/**
 * Add a job record if it doesn't already exist (dedup by URL).
 * Returns true if added, false if duplicate.
 */
export async function addJob(job: JobRecord): Promise<boolean> {
  const existingUrls = await getExistingJobUrls();
  const normalized = normalizeUrl(job.jobUrl);

  if (existingUrls.has(normalized)) {
    return false;
  }

  await appendRows(SHEET_NAMES.jobs, [jobToRow(job)]);
  return true;
}

/**
 * Add multiple jobs at once, skipping duplicates.
 * Returns the number of new jobs added.
 */
export async function batchAddJobs(jobs: readonly JobRecord[]): Promise<number> {
  if (jobs.length === 0) return 0;

  const existingUrls = await getExistingJobUrls();
  const newJobs = jobs.filter(
    (job) => !existingUrls.has(normalizeUrl(job.jobUrl)),
  );

  if (newJobs.length === 0) return 0;

  await appendRows(SHEET_NAMES.jobs, newJobs.map(jobToRow));
  return newJobs.length;
}

/**
 * Ensure the header row exists.
 */
export async function ensureJobHeaders(): Promise<void> {
  const rows = await getRows(SHEET_NAMES.jobs);
  if (rows.length === 0) {
    await appendRows(SHEET_NAMES.jobs, [HEADERS]);
  }
}

function jobToRow(job: JobRecord): string[] {
  return [
    job.companyName,
    job.jobUrl,
    job.title,
    job.contractType,
    job.techStack,
    job.compensation,
    job.workStyle,
    String(job.aiScore),
    job.aiSummary,
    job.discoveredAt,
  ];
}
