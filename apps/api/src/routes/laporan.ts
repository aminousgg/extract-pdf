import { Router, Request, Response } from 'express';
import db from '../db';
import { extractPdf } from '../services/pdfExtract';

const router = Router();

router.post('/upload', async (req: Request, res: Response) => {
  try {
    const file = (req as any).file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const tanggal = req.body.tanggal || new Date().toISOString().split('T')[0];
    const insertLaporan = db.prepare(
      'INSERT INTO laporan_harian (tanggal, file_pdf, status) VALUES (?, ?, ?)'
    );
    const result = insertLaporan.run(tanggal, file.filename, 'pending');
    const laporanId = result.lastInsertRowid as number;

    const extractResult = await extractPdf(file.path);

    if (extractResult.success && extractResult.data) {
      const insertDetail = db.prepare(
        `INSERT INTO detail_cabang 
        (laporan_id, nama_cabang, laba, laba_mtm_pct, dpk_rencana, dpk_realisasi, dpk_pct,
         kredit_produktif_bruto, kredit_konsumtif_bruto, ekspansi_netto, ldr, ldr_mtm_pct,
         npl_ratio, roa, bopo, kol_2a, kol_2b, kol_2c)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      const updateStatus = db.prepare('UPDATE laporan_harian SET status = ? WHERE id = ?');

      const details = extractResult.data;
      db.transaction(() => {
        for (const d of details) {
          insertDetail.run(
            laporanId, d.nama_cabang, d.laba, d.laba_mtm_pct,
            d.dpk_rencana, d.dpk_realisasi, d.dpk_pct,
            d.kredit_produktif_bruto, d.kredit_konsumtif_bruto, d.ekspansi_netto,
            d.ldr, d.ldr_mtm_pct, d.npl_ratio, d.roa, d.bopo,
            d.kol_2a, d.kol_2b, d.kol_2c
          );
        }
        updateStatus.run('success', laporanId);
      })();

      res.json({ id: laporanId, status: 'success', data: details });
    } else {
      db.prepare('UPDATE laporan_harian SET status = ? WHERE id = ?').run('failed', laporanId);
      res.json({
        id: laporanId,
        status: 'failed',
        error: extractResult.error || 'Extraction failed',
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;
  const tanggalMulai = req.query.tanggal_mulai as string;
  const tanggalSelesai = req.query.tanggal_selesai as string;

  let query = 'SELECT * FROM laporan_harian';
  const params: any[] = [];
  const conditions: string[] = [];

  if (tanggalMulai) {
    conditions.push('tanggal >= ?');
    params.push(tanggalMulai);
  }
  if (tanggalSelesai) {
    conditions.push('tanggal <= ?');
    params.push(tanggalSelesai);
  }
  if (conditions.length) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  const countResult = db.prepare(
    query.replace('SELECT *', 'SELECT COUNT(*) as total')
  ).get(...params) as { total: number };

  query += ' ORDER BY tanggal DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  const rows = db.prepare(query).all(...params);

  res.json({
    data: rows,
    pagination: {
      page,
      limit,
      total: countResult.total,
      totalPages: Math.ceil(countResult.total / limit),
    },
  });
});

router.get('/:id', (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const laporan = db.prepare('SELECT * FROM laporan_harian WHERE id = ?').get(id);
  if (!laporan) {
    res.status(404).json({ error: 'Laporan not found' });
    return;
  }
  const details = db.prepare('SELECT * FROM detail_cabang WHERE laporan_id = ?').all(id);
  res.json({ ...laporan, detail_cabang: details });
});

router.put('/:id', (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const { details } = req.body;
  if (!details) {
    res.status(400).json({ error: 'Details required' });
    return;
  }

  const updateDetail = db.prepare(
    `UPDATE detail_cabang SET
      laba = ?, laba_mtm_pct = ?, dpk_rencana = ?, dpk_realisasi = ?, dpk_pct = ?,
      kredit_produktif_bruto = ?, kredit_konsumtif_bruto = ?, ekspansi_netto = ?,
      ldr = ?, ldr_mtm_pct = ?, npl_ratio = ?, roa = ?, bopo = ?,
      kol_2a = ?, kol_2b = ?, kol_2c = ?
    WHERE id = ? AND laporan_id = ?`
  );

  db.transaction(() => {
    for (const d of details) {
      updateDetail.run(
        d.laba, d.laba_mtm_pct, d.dpk_rencana, d.dpk_realisasi, d.dpk_pct,
        d.kredit_produktif_bruto, d.kredit_konsumtif_bruto, d.ekspansi_netto,
        d.ldr, d.ldr_mtm_pct, d.npl_ratio, d.roa, d.bopo,
        d.kol_2a, d.kol_2b, d.kol_2c,
        d.id, id
      );
    }
  })();

  res.json({ success: true });
});

router.delete('/:id', (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  db.prepare('DELETE FROM laporan_harian WHERE id = ?').run(id);
  res.json({ success: true });
});

export default router;
