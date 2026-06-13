CREATE TABLE IF NOT EXISTS laporan_harian (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanggal DATE NOT NULL UNIQUE,
  file_pdf TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS detail_cabang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  laporan_id INTEGER NOT NULL REFERENCES laporan_harian(id) ON DELETE CASCADE,
  nama_cabang TEXT NOT NULL,
  laba REAL,
  laba_mtm_pct REAL,
  dpk_rencana REAL,
  dpk_realisasi REAL,
  dpk_pct REAL,
  kredit_produktif_bruto REAL,
  kredit_konsumtif_bruto REAL,
  ekspansi_netto REAL,
  ldr REAL,
  ldr_mtm_pct REAL,
  npl_ratio REAL,
  roa REAL,
  bopo REAL,
  kol_2a REAL,
  kol_2b REAL,
  kol_2c REAL,
  kredit_produktif_mtm_pct REAL,
  kredit_konsumtif_mtm_pct REAL,
  kredit_produktif_runoff REAL,
  kredit_konsumtif_runoff REAL,
  kredit_produktif_rencana REAL,
  kredit_konsumtif_rencana REAL,
  kredit_produktif_realisasi REAL,
  kredit_konsumtif_realisasi REAL
);

CREATE TABLE IF NOT EXISTS thresholds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  metric TEXT NOT NULL,
  warning_min REAL,
  warning_max REAL,
  danger_min REAL,
  danger_max REAL
);

CREATE INDEX IF NOT EXISTS idx_detail_laporan ON detail_cabang(laporan_id);
CREATE INDEX IF NOT EXISTS idx_detail_cabang_tanggal ON detail_cabang(nama_cabang);
