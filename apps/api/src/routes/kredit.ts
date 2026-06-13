import { Router, Request, Response } from 'express';
import db from '../db';

const router = Router();
const CABANG_LIST = ['Tegal', 'Kota', 'Margadana', 'Gabungan'];

router.get('/summary', (req: Request, res: Response) => {
  const cabang = (req.query.cabang as string) || 'Gabungan';
  const tanggalMulai = req.query.tanggal_mulai as string;
  const tanggalSelesai = req.query.tanggal_selesai as string;

  if (cabang === 'Gabungan') {
    let subQuery = `SELECT id FROM laporan_harian`;
    const subParams: any[] = [];
    const conditions: string[] = [];
    if (tanggalMulai) {
      conditions.push('tanggal >= ?');
      subParams.push(tanggalMulai);
    }
    if (tanggalSelesai) {
      conditions.push('tanggal <= ?');
      subParams.push(tanggalSelesai);
    }
    if (conditions.length) subQuery += ' WHERE ' + conditions.join(' AND ');
    subQuery += ' ORDER BY tanggal DESC LIMIT 1';

    const latestLaporan = db.prepare(subQuery).get(...subParams) as any;
    if (!latestLaporan) {
      res.json({ data: null });
      return;
    }

    const row = db.prepare(`
      SELECT
        SUM(kredit_produktif_bruto) as kredit_produktif_bruto,
        SUM(kredit_konsumtif_bruto) as kredit_konsumtif_bruto,
        SUM(ekspansi_netto) as ekspansi_netto,
        AVG(kredit_produktif_mtm_pct) as kredit_produktif_mtm_pct,
        AVG(kredit_konsumtif_mtm_pct) as kredit_konsumtif_mtm_pct,
        SUM(kredit_produktif_runoff) as kredit_produktif_runoff,
        SUM(kredit_konsumtif_runoff) as kredit_konsumtif_runoff,
        SUM(kredit_produktif_rencana) as kredit_produktif_rencana,
        SUM(kredit_konsumtif_rencana) as kredit_konsumtif_rencana,
        SUM(kredit_produktif_realisasi) as kredit_produktif_realisasi,
        SUM(kredit_konsumtif_realisasi) as kredit_konsumtif_realisasi
      FROM detail_cabang WHERE laporan_id = ?
    `).get(latestLaporan.id) as any;

    const totalBruto = (row.kredit_produktif_bruto || 0) + (row.kredit_konsumtif_bruto || 0);
    const pctProduktif = totalBruto ? ((row.kredit_produktif_bruto || 0) / totalBruto) * 100 : 0;
    const pctKonsumtif = totalBruto ? ((row.kredit_konsumtif_bruto || 0) / totalBruto) * 100 : 0;

    res.json({
      data: {
        ...row,
        total_bruto: totalBruto,
        pct_produktif: pctProduktif,
        pct_konsumtif: pctKonsumtif,
        nama_cabang: 'Gabungan',
      },
    });
    return;
  }

  let query = `
    SELECT d.*, l.tanggal
    FROM detail_cabang d
    JOIN laporan_harian l ON d.laporan_id = l.id
    WHERE d.nama_cabang = ?
  `;
  const params: any[] = [cabang];

  if (tanggalMulai) {
    query += ' AND l.tanggal >= ?';
    params.push(tanggalMulai);
  }
  if (tanggalSelesai) {
    query += ' AND l.tanggal <= ?';
    params.push(tanggalSelesai);
  }

  query += ' ORDER BY l.tanggal DESC LIMIT 1';

  const latest = db.prepare(query).get(...params) as any;
  if (!latest) {
    res.json({ data: null });
    return;
  }

  const totalBruto =
    (latest.kredit_produktif_bruto || 0) + (latest.kredit_konsumtif_bruto || 0);
  const pctProduktif = totalBruto
    ? ((latest.kredit_produktif_bruto || 0) / totalBruto) * 100
    : 0;
  const pctKonsumtif = totalBruto
    ? ((latest.kredit_konsumtif_bruto || 0) / totalBruto) * 100
    : 0;

  res.json({
    data: {
      ...latest,
      total_bruto: totalBruto,
      pct_produktif: pctProduktif,
      pct_konsumtif: pctKonsumtif,
    },
  });
});

router.get('/perbandingan-mtm', (req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT d.nama_cabang, d.kredit_produktif_mtm_pct, d.kredit_konsumtif_mtm_pct
    FROM detail_cabang d
    JOIN laporan_harian l ON d.laporan_id = l.id
    WHERE l.id = (SELECT id FROM laporan_harian ORDER BY tanggal DESC LIMIT 1)
  `).all() as any[];

  res.json({ data: rows });
});

router.get('/trend', (req: Request, res: Response) => {
  const cabang = (req.query.cabang as string) || 'Gabungan';
  const tanggalMulai = req.query.tanggal_mulai as string;
  const tanggalSelesai = req.query.tanggal_selesai as string;

  let query: string;
  const params: any[] = [];

  if (cabang === 'Gabungan') {
    query = `
      SELECT SUM(d.kredit_produktif_bruto) as kredit_produktif_bruto,
             SUM(d.kredit_konsumtif_bruto) as kredit_konsumtif_bruto,
             l.tanggal
      FROM detail_cabang d
      JOIN laporan_harian l ON d.laporan_id = l.id
    `;
    const conditions: string[] = [];
    if (tanggalMulai) {
      conditions.push('l.tanggal >= ?');
      params.push(tanggalMulai);
    }
    if (tanggalSelesai) {
      conditions.push('l.tanggal <= ?');
      params.push(tanggalSelesai);
    }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' GROUP BY l.tanggal ORDER BY l.tanggal ASC';
  } else {
    query = `
      SELECT d.kredit_produktif_bruto, d.kredit_konsumtif_bruto, l.tanggal
      FROM detail_cabang d
      JOIN laporan_harian l ON d.laporan_id = l.id
      WHERE d.nama_cabang = ?
    `;
    params.push(cabang);

    if (tanggalMulai) {
      query += ' AND l.tanggal >= ?';
      params.push(tanggalMulai);
    }
    if (tanggalSelesai) {
      query += ' AND l.tanggal <= ?';
      params.push(tanggalSelesai);
    }

    query += ' ORDER BY l.tanggal ASC';
  }

  const rows = db.prepare(query).all(...params);

  res.json({ data: rows, cabang });
});

router.get('/rencana-realisasi', (req: Request, res: Response) => {
  const laporanId = db.prepare(`SELECT id FROM laporan_harian ORDER BY tanggal DESC LIMIT 1`).get() as any;
  if (!laporanId) {
    res.json({ data: [] });
    return;
  }

  const cabangRows = db.prepare(`
    SELECT d.*, l.tanggal
    FROM detail_cabang d
    JOIN laporan_harian l ON d.laporan_id = l.id
    WHERE l.id = ? AND d.nama_cabang != 'Gabungan'
  `).all(laporanId.id) as any[];

  const gabunganRow: Record<string, any> = { nama_cabang: 'Gabungan', laporan_id: laporanId.id };
  const sumFields = [
    'kredit_produktif_bruto', 'kredit_konsumtif_bruto',
    'kredit_produktif_runoff', 'kredit_konsumtif_runoff',
    'kredit_produktif_rencana', 'kredit_konsumtif_rencana',
    'kredit_produktif_realisasi', 'kredit_konsumtif_realisasi',
    'ekspansi_netto',
  ];
  const avgFields = ['kredit_produktif_mtm_pct', 'kredit_konsumtif_mtm_pct'];

  for (const field of sumFields) {
    gabunganRow[field] = cabangRows.reduce((sum, r) => sum + (r[field] || 0), 0);
  }
  for (const field of avgFields) {
    const vals = cabangRows.map(r => r[field]).filter((v: any) => v != null);
    gabunganRow[field] = vals.length ? vals.reduce((a: number, b: number) => a + b, 0) / vals.length : null;
  }

  res.json({ data: [...cabangRows, gabunganRow] });
});

export default router;
