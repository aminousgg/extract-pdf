import { google } from 'googleapis';
import path from 'path';

const KEY_PATH = path.resolve(__dirname, '../../../../key.json');
const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

export async function syncToSheet(data: any[], spreadsheetId: string) {
  const auth = new google.auth.GoogleAuth({
    keyFile: KEY_PATH,
    scopes: SCOPES,
  });

  const sheets = google.sheets({ version: 'v4', auth });
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: 'Sheet1!A1',
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: data },
  });
}
