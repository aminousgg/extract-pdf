import db from './index';
import path from 'path';
import { execSync } from 'child_process';

const pdfPath = path.resolve(__dirname, '../../../../coba.pdf');
const extractorPath = path.resolve(__dirname, '../../../../extractor/extract.py');

try {
  const output = execSync(
    `python3 "${extractorPath}" "${pdfPath}" --json`,
    { encoding: 'utf8', timeout: 30000 }
  );
  const data = JSON.parse(output);

  const insertLaporan = db.prepare(
    `INSERT OR IGNORE INTO laporan_harian (tanggal, file_pdf, status) VALUES (?, ?, ?)`
  );
  const insertDetail = db.prepare(
    `INSERT INTO detail_cabang 
    (laporan_id, nama_cabang, laba, laba_mtm_pct, dpk_rencana, dpk_realisasi, dpk_pct,
     kredit_produktif_bruto, kredit_konsumtif_bruto, ekspansi_netto, ldr, ldr_mtm_pct,
     npl_ratio, roa, bopo, kol_2a, kol_2b, kol_2c,
     kredit_produktif_mtm_pct, kredit_konsumtif_mtm_pct,
     kredit_produktif_runoff, kredit_konsumtif_runoff,
     kredit_produktif_rencana, kredit_konsumtif_rencana,
     kredit_produktif_realisasi, kredit_konsumtif_realisasi)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const result = insertLaporan.run('2026-06-11', 'coba.pdf', 'success');
  const laporanId = result.lastInsertRowid as number;

  db.transaction(() => {
    for (const d of data) {
      insertDetail.run(
        laporanId, d.nama_cabang, d.laba, d.laba_mtm_pct,
        d.dpk_rencana, d.dpk_realisasi, d.dpk_pct,
        d.kredit_produktif_bruto, d.kredit_konsumtif_bruto, d.ekspansi_netto,
        d.ldr, d.ldr_mtm_pct, d.npl_ratio, d.roa, d.bopo,
        d.kol_2a, d.kol_2b, d.kol_2c,
        d.kredit_produktif_mtm_pct, d.kredit_konsumtif_mtm_pct,
        d.kredit_produktif_runoff, d.kredit_konsumtif_runoff,
        d.kredit_produktif_rencana, d.kredit_konsumtif_rencana,
        d.kredit_produktif_realisasi, d.kredit_konsumtif_realisasi
      );
    }
  })();

  console.log(`Seeded ${data.length} cabang entries untuk laporan ${laporanId}`);
} catch (err: any) {
  console.error('Seed failed:', err.message);
}
