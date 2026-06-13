import { execSync } from 'child_process';
import path from 'path';

interface ExtractionResult {
  success: boolean;
  data?: any[];
  error?: string;
}

export async function extractPdf(pdfPath: string): Promise<ExtractionResult> {
  const extractorPath = path.resolve(__dirname, '../../../../extractor/extract.py');

  try {
    const output = execSync(
      `python3 "${extractorPath}" "${pdfPath}" --json`,
      { encoding: 'utf8', timeout: 30000 }
    );
    return { success: true, data: JSON.parse(output) };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}
