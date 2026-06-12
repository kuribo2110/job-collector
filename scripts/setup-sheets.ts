/**
 * Set up Google Sheets — creates the spreadsheet and sheets automatically.
 * Run: npx tsx scripts/setup-sheets.ts
 *
 * If GOOGLE_SHEETS_ID is not set, creates a new spreadsheet and prints the ID.
 * If GOOGLE_SHEETS_ID is set, ensures the required sheets exist with headers.
 */

import 'dotenv/config';
import { google } from 'googleapis';
import { ensureCompanyHeaders } from '../src/storage/company-sheet.js';
import { ensureJobHeaders } from '../src/storage/jobs-sheet.js';
import { SHEET_NAMES } from '../src/config/constants.js';

function getAuth() {
  const key = process.env['GOOGLE_SERVICE_ACCOUNT_KEY'];
  if (!key) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY is required');
  }
  const credentials = JSON.parse(key) as { client_email: string; private_key: string };
  return new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/drive'],
  });
}

async function createSpreadsheet(): Promise<string> {
  const auth = getAuth();
  const sheets = google.sheets({ version: 'v4', auth });

  const response = await sheets.spreadsheets.create({
    requestBody: {
      properties: {
        title: 'Job Collector - 案件収集',
      },
      sheets: [
        { properties: { title: SHEET_NAMES.companies } },
        { properties: { title: SHEET_NAMES.jobs } },
      ],
    },
  });

  const spreadsheetId = response.data.spreadsheetId!;
  const url = response.data.spreadsheetUrl!;

  console.log('\n✅ スプレッドシートを作成しました！');
  console.log(`  ID:  ${spreadsheetId}`);
  console.log(`  URL: ${url}`);
  console.log('\n📋 .env に以下を追加してください:');
  console.log(`  GOOGLE_SHEETS_ID=${spreadsheetId}`);

  return spreadsheetId;
}

async function ensureSheetsExist(spreadsheetId: string): Promise<void> {
  const auth = getAuth();
  const sheets = google.sheets({ version: 'v4', auth });

  // Get existing sheet names
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existingSheets = meta.data.sheets?.map((s) => s.properties?.title) ?? [];

  const requiredSheets = [SHEET_NAMES.companies, SHEET_NAMES.jobs];
  const missing = requiredSheets.filter((name) => !existingSheets.includes(name));

  if (missing.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: missing.map((title) => ({
          addSheet: { properties: { title } },
        })),
      },
    });
    console.log(`  シートを追加: ${missing.join(', ')}`);
  }
}

async function main() {
  console.log('🔧 Google Sheets セットアップ...\n');

  const existingId = process.env['GOOGLE_SHEETS_ID'];

  if (!existingId || existingId === 'your-spreadsheet-id') {
    // Create new spreadsheet
    console.log('  新しいスプレッドシートを作成します...');
    const newId = await createSpreadsheet();

    // Set env for header creation
    process.env['GOOGLE_SHEETS_ID'] = newId;
  } else {
    console.log(`  既存のスプレッドシートを使用: ${existingId}`);
    await ensureSheetsExist(existingId);
  }

  // Ensure headers
  process.env['GEMINI_API_KEY'] = process.env['GEMINI_API_KEY'] || 'dummy-for-setup';
  console.log('  ヘッダー行を設定中...');
  await ensureCompanyHeaders();
  await ensureJobHeaders();

  console.log('\n✅ セットアップ完了！');
}

main().catch((error) => {
  console.error('セットアップ失敗:', error);
  process.exit(1);
});
