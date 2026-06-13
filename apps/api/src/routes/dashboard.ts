import { Router, Request, Response } from 'express';
import db from '../db';

const router = Router();

const CABANG_LIST = ['Tegal', 'Kota', 'Margadana', 'Gabungan'];

router.get('/summary', (req: Request, res: Response) => {
  const cabang = req.query.cabang as string || 'Gabungan';
  const tanggalMulai = req.query.tanggal_mulai as string;
  const tanggalSelesai = req.query.tanggal_selesai as string;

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

  const thresholds = db.prepare('SELECT * FROM thresholds').all() as any[];

  res.json({
    data: latest,
    thresholds,
    cabang_list: CABANG_LIST,
  });
});

router.get('/trend', (req: Request, res: Response) => {
  const metric = req.query.metric as string || 'laba';
  const cabang = req.query.cabang as string || 'Gabungan';
  const tanggalMulai = req.query.tanggal_mulai as string;
  const tanggalSelesai = req.query.tanggal_selesai as string;

  const metricMap: Record<string, string> = {
    laba: 'd.laba',
    dpk: 'd.dpk_realisasi',
    npl: 'd.npl_ratio',
    bopo: 'd.bopo',
    roa: 'd.roa',
    ldr: 'd.ldr',
  };

  const column = metricMap[metric] || 'd.laba';

  let query = `
    SELECT ${column} as value, d.laba as laba, d.dpk_realisasi as dpk,
           d.ldr, d.npl_ratio, d.roa, d.bopo, l.tanggal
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

  query += ' ORDER BY l.tanggal ASC';
  const rows = db.prepare(query).all(...params);

  res.json({ data: rows, metric, cabang });
});

router.get('/branch-table', (req: Request, res: Response) => {
  const sub = db.prepare(`
    SELECT l.tanggal, d.* 
    FROM detail_cabang d 
    JOIN laporan_harian l ON d.laporan_id = l.id 
    WHERE l.id = (SELECT id FROM laporan_harian ORDER BY tanggal DESC LIMIT 1)
  `).all();

  const thresholds = db.prepare('SELECT * FROM thresholds').all() as any[];

  const getStatus = (metric: string, value: number | null): 'safe' | 'warning' | 'danger' => {
    if (value === null) return 'safe';
    const t = thresholds.find((th: any) => th.metric === metric);
    if (!t) return 'safe';
    if (t.danger_max !== null && value > t.danger_max) return 'danger';
    if (t.danger_min !== null && value < t.danger_min) return 'danger';
    if (t.warning_max !== null && value > t.warning_max) return 'warning';
    if (t.warning_min !== null && value < t.warning_min) return 'warning';
    return 'safe';
  };

  const rows = (sub as any[]).map((row: any) => ({
    ...row,
    status_npl: getStatus('npl_ratio', row.npl_ratio),
    status_ldr: getStatus('ldr', row.ldr),
    status_bopo: getStatus('bopo', row.bopo),
  }));

  res.json({ data: rows, thresholds });
});

export default router;
