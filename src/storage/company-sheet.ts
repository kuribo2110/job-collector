/**
 * Company list operations on Google Sheets.
 */

import { SHEET_NAMES } from '../config/constants.js';
import type { Company, CompanyStatus } from '../types/schema.js';
import { getRows, appendRows, updateRow } from './sheets-client.js';

const HEADERS = [
  '企業名',
  '企業URL',
  'キャリアページURL',
  'ステータス',
  '最終クロール日',
  '備考',
];

/**
 * Get all companies from the sheet.
 */
export async function getCompanies(): Promise<Company[]> {
  const rows = await getRows(SHEET_NAMES.companies);

  // Skip header row
  return rows.slice(1).map(rowToCompany);
}

/**
 * Get only active companies (for crawling).
 */
export async function getActiveCompanies(): Promise<Company[]> {
  const companies = await getCompanies();
  return companies.filter((c) => c.status === 'active');
}

/**
 * Add a new company. Returns false if already exists (by domain).
 */
export async function addCompany(company: Company): Promise<boolean> {
  const existing = await getCompanies();
  const domain = new URL(company.companyUrl).hostname.toLowerCase();

  const isDuplicate = existing.some((c) => {
    try {
      return new URL(c.companyUrl).hostname.toLowerCase() === domain;
    } catch {
      return false;
    }
  });

  if (isDuplicate) {
    return false;
  }

  await appendRows(SHEET_NAMES.companies, [companyToRow(company)]);
  return true;
}

/**
 * Update a company's status.
 */
export async function updateCompanyStatus(
  companyUrl: string,
  status: CompanyStatus,
): Promise<void> {
  const rows = await getRows(SHEET_NAMES.companies);
  const domain = new URL(companyUrl).hostname.toLowerCase();

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;

    try {
      const rowDomain = new URL(row[1] ?? '').hostname.toLowerCase();
      if (rowDomain === domain) {
        const updated = [...row];
        updated[3] = status;
        await updateRow(SHEET_NAMES.companies, i + 1, updated);
        return;
      }
    } catch {
      continue;
    }
  }
}

/**
 * Update a company's career page URL and last crawled date.
 */
export async function updateCompanyCrawlInfo(
  companyUrl: string,
  careerPageUrl: string | null,
  lastCrawled: string,
): Promise<void> {
  const rows = await getRows(SHEET_NAMES.companies);
  const domain = new URL(companyUrl).hostname.toLowerCase();

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;

    try {
      const rowDomain = new URL(row[1] ?? '').hostname.toLowerCase();
      if (rowDomain === domain) {
        const updated = [...row];
        updated[2] = careerPageUrl ?? '';
        updated[4] = lastCrawled;
        await updateRow(SHEET_NAMES.companies, i + 1, updated);
        return;
      }
    } catch {
      continue;
    }
  }
}

/**
 * Ensure the header row exists.
 */
export async function ensureCompanyHeaders(): Promise<void> {
  const rows = await getRows(SHEET_NAMES.companies);
  if (rows.length === 0) {
    await appendRows(SHEET_NAMES.companies, [HEADERS]);
  }
}

function rowToCompany(row: string[]): Company {
  return {
    companyName: row[0] ?? '',
    companyUrl: row[1] ?? '',
    careerPageUrl: row[2] || null,
    status: (row[3] as CompanyStatus) || 'active',
    lastCrawled: row[4] || null,
    notes: row[5] ?? '',
  };
}

function companyToRow(company: Company): string[] {
  return [
    company.companyName,
    company.companyUrl,
    company.careerPageUrl ?? '',
    company.status,
    company.lastCrawled ?? '',
    company.notes,
  ];
}
