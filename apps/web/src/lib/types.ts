export interface LaporanHarian {
  id: number;
  tanggal: string;
  file_pdf: string;
  status: 'pending' | 'success' | 'failed' | 'review';
  uploaded_at: string;
}

export interface DetailCabang {
  id: number;
  laporan_id: number;
  nama_cabang: string;
  laba: number | null;
  laba_mtm_pct: number | null;
  dpk_rencana: number | null;
  dpk_realisasi: number | null;
  dpk_pct: number | null;
  kredit_produktif_bruto: number | null;
  kredit_konsumtif_bruto: number | null;
  ekspansi_netto: number | null;
  ldr: number | null;
  ldr_mtm_pct: number | null;
  npl_ratio: number | null;
  roa: number | null;
  bopo: number | null;
  kol_2a: number | null;
  kol_2b: number | null;
  kol_2c: number | null;
}

export interface Threshold {
  id: number;
  metric: string;
  warning_min: number | null;
  warning_max: number | null;
  danger_min: number | null;
  danger_max: number | null;
}

export interface TrendPoint {
  tanggal: string;
  laba: number | null;
  dpk: number | null;
  ldr: number | null;
  npl_ratio: number | null;
  roa: number | null;
  bopo: number | null;
  value: number | null;
}
