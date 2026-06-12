/**
 * Test the recursive scanning pipeline for a single company.
 * Run: npx tsx scripts/test-single-company.ts [company_url] [company_name]
 *
 * Recursively follows links, finds job pages, extracts with AI,
 * and records to the 求人一覧 sheet.
 */

import 'dotenv/config';
import { initBrowser, closeBrowser } from '../src/crawler/page-crawler.js';
import { recursiveScan } from '../src/crawler/recursive-scanner.js';
import { ensureJobHeaders } from '../src/storage/jobs-sheet.js';
import { getEnv } from '../src/config/env.js';

const DEFAULT_URL = 'https://smarthr.co.jp';

async function main() {
  getEnv();

  const companyUrl = process.argv[2] || DEFAULT_URL;
  const companyName = process.argv[3] || new URL(companyUrl).hostname;
  console.log(`\n🔍 Recursive scan: ${companyName} (${companyUrl})\n`);

  await initBrowser();
  await ensureJobHeaders();

  try {
    const output = await recursiveScan({ companyName, companyUrl });

    console.log('\n' + '═'.repeat(50));
    console.log(`📊 Results for ${companyName}`);
    console.log('═'.repeat(50));
    console.log(`   Pages visited: ${output.pagesVisited}`);
    console.log(`   Job pages found: ${output.jobPagesFound}`);
    console.log(`   Jobs extracted: ${output.jobsExtracted}`);
    console.log(`   Jobs saved (new): ${output.jobsSaved}`);
    console.log(`   Duplicates skipped: ${output.jobsExtracted - output.jobsSaved}`);
    console.log('\n✅ Done!');
  } finally {
    await closeBrowser();
  }
}

main().catch((error) => {
  closeBrowser().catch(() => {});
  console.error('Scan failed:', error);
  process.exit(1);
});
