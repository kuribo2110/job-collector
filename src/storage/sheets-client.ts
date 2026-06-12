/**
 * Google Sheets API wrapper.
 * Provides authenticated access to read/write spreadsheet data.
 */

import { google, type sheets_v4 } from 'googleapis';
import { getEnv } from '../config/env.js';

let sheetsClient: sheets_v4.Sheets | null = null;

/**
 * Get an authenticated Google Sheets client.
 */
export function getSheetsClient(): sheets_v4.Sheets {
  if (sheetsClient) {
    return sheetsClient;
  }

  const env = getEnv();
  const credentials = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_KEY) as {
    client_email: string;
    private_key: string;
  };

  const auth = new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  sheetsClient = google.sheets({ version: 'v4', auth });
  return sheetsClient;
}

/**
 * Read all rows from a sheet.
 * Automatically creates the sheet if it doesn't exist.
 */
export async function getRows(sheetName: string): Promise<string[][]> {
  const env = getEnv();
  const sheets = getSheetsClient();

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: env.GOOGLE_SHEETS_ID,
      range: `${sheetName}!A:Z`,
    });

    return (response.data.values as string[][] | undefined) ?? [];
  } catch (error: unknown) {
    if (isSheetNotFoundError(error)) {
      await createSheet(sheetName);
      return [];
    }
    throw error;
  }
}

/**
 * Append rows to a sheet.
 * Automatically creates the sheet if it doesn't exist.
 */
export async function appendRows(
  sheetName: string,
  rows: string[][],
): Promise<number> {
  if (rows.length === 0) return 0;

  const env = getEnv();
  const sheets = getSheetsClient();

  try {
    const response = await sheets.spreadsheets.values.append({
      spreadsheetId: env.GOOGLE_SHEETS_ID,
      range: `${sheetName}!A:Z`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: rows },
    });

    return response.data.updates?.updatedRows ?? 0;
  } catch (error: unknown) {
    if (isSheetNotFoundError(error)) {
      await createSheet(sheetName);
      // Retry after creating
      const response = await sheets.spreadsheets.values.append({
        spreadsheetId: env.GOOGLE_SHEETS_ID,
        range: `${sheetName}!A:Z`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: rows },
      });
      return response.data.updates?.updatedRows ?? 0;
    }
    throw error;
  }
}

/**
 * Update a specific row (1-indexed, row 1 = header).
 */
export async function updateRow(
  sheetName: string,
  rowIndex: number,
  values: string[],
): Promise<void> {
  const env = getEnv();
  const sheets = getSheetsClient();

  await sheets.spreadsheets.values.update({
    spreadsheetId: env.GOOGLE_SHEETS_ID,
    range: `${sheetName}!A${rowIndex}:Z${rowIndex}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [values] },
  });
}

/**
 * Create a new sheet (tab) in the spreadsheet.
 */
export async function createSheet(sheetName: string): Promise<void> {
  const env = getEnv();
  const sheets = getSheetsClient();

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: env.GOOGLE_SHEETS_ID,
    requestBody: {
      requests: [
        { addSheet: { properties: { title: sheetName } } },
      ],
    },
  });
}

/**
 * Check if an error is a "sheet not found" error (400 Unable to parse range).
 */
function isSheetNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  if ('status' in error && (error as { status: number }).status === 400) return true;
  if ('code' in error && (error as { code: number }).code === 400) return true;
  return false;
}

/**
 * Reset the cached client (for testing).
 */
export function resetSheetsClient(): void {
  sheetsClient = null;
}
