/**
 * Seed the company list with known companies that hire freelance JS/TS engineers.
 * Run: npx tsx scripts/seed-companies.ts
 */

import 'dotenv/config';
import { addCompany, ensureCompanyHeaders } from '../src/storage/company-sheet.js';
import type { Company } from '../src/types/schema.js';

const SEED_COMPANIES: Company[] = [
  { companyName: 'SmartHR', companyUrl: 'https://smarthr.co.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'HR SaaS' },
  { companyName: 'LayerX', companyUrl: 'https://layerx.co.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'DX/Fintech' },
  { companyName: 'Ubie', companyUrl: 'https://ubie.life', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Healthcare AI' },
  { companyName: 'Money Forward', companyUrl: 'https://moneyforward.com', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Fintech' },
  { companyName: 'Timee', companyUrl: 'https://timee.co.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Gig economy' },
  { companyName: 'ANDPAD', companyUrl: 'https://andpad.co.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Construction DX' },
  { companyName: 'Visional', companyUrl: 'https://www.visional.inc', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'HR Tech' },
  { companyName: 'freee', companyUrl: 'https://www.freee.co.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Accounting SaaS' },
  { companyName: 'Sansan', companyUrl: 'https://jp.sansan.com', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Business card SaaS' },
  { companyName: 'PLAID', companyUrl: 'https://plaid.co.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'CX platform' },
  { companyName: 'Chatwork', companyUrl: 'https://corp.chatwork.com', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Business chat' },
  { companyName: 'Yappli', companyUrl: 'https://yappli.co.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'App platform' },
  { companyName: 'HERP', companyUrl: 'https://herp.co.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'ATS/HR' },
  { companyName: 'STORES', companyUrl: 'https://www.st.inc', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'EC platform' },
  { companyName: 'Luup', companyUrl: 'https://luup.sc', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Micro mobility' },
  { companyName: 'Finatext', companyUrl: 'https://finatext.com', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Fintech' },
  { companyName: 'estie', companyUrl: 'https://www.estie.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Real estate DX' },
  { companyName: 'Asobica', companyUrl: 'https://asobica.co.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Community platform' },
  { companyName: 'Voicy', companyUrl: 'https://voicy.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Audio platform' },
  { companyName: 'Because', companyUrl: 'https://because-inc.jp', careerPageUrl: null, status: 'active', lastCrawled: null, notes: 'Marketing DX' },
];

async function main() {
  console.log('Setting up company sheet headers...');
  await ensureCompanyHeaders();

  console.log(`Seeding ${SEED_COMPANIES.length} companies...`);
  let added = 0;

  for (const company of SEED_COMPANIES) {
    const wasAdded = await addCompany(company);
    if (wasAdded) {
      console.log(`  ✓ Added: ${company.companyName}`);
      added++;
    } else {
      console.log(`  - Skipped (exists): ${company.companyName}`);
    }
  }

  console.log(`\nDone! Added ${added} new companies.`);
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
