# Spesifikasi Teknis — Dashboard Pertumbuhan Keuangan Bank

## 1. Ringkasan Proyek

Aplikasi web dashboard untuk memantau pertumbuhan keuangan harian/bulanan bank (Cab. Tegal, Cap. Kota, Cap. Margadana, Gabungan), berdasarkan data dari laporan PDF harian yang diunggah secara rutin. Data hasil ekstraksi disimpan ke database SQLite, lalu ditampilkan dalam bentuk dashboard interaktif.

## 2. Tech Stack

| Layer | Teknologi |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS |
| Charting | Recharts (line, bar) |
| State / data fetching | TanStack Query (React Query) |
| Backend / API | Node.js + Express (TypeScript) |
| Database | SQLite (via `better-sqlite3` / Prisma) |
| Ekstraksi PDF | Python (`pdfplumber`) — service terpisah, dipanggil via API atau cron job |
| Sinkron Google Sheet | Google Sheets API (`googleapis`), dijalankan setiap kali insert baru |
| Autentikasi (opsional) | JWT sederhana (admin upload PDF) |

## 3. Tema & Desain (Nuansa Bank Jateng)

Tema simple, korporat, dominan biru — sesuai identitas Bank Jateng.

| Token Tailwind | Hex | Penggunaan |
|---|---|---|
| `primary-700` | `#003366` | Header, sidebar aktif, judul utama |
| `primary-600` | `#005B96` | Tombol utama, link aktif |
| `primary-500` | `#0077B6` | Aksen grafik, ikon |
| `primary-100` | `#E6F1FB` | Background card metrik, hover state |
| `accent-amber` | `#F2A623` | Highlight perubahan positif besar (opsional) |
| `success` | `#1D9E75` | Indikator naik (mtm positif) |
| `danger` | `#E24B4A` | Indikator turun (mtm negatif) |
| `neutral-50` | `#F8F9FA` | Background halaman |
| `neutral-800` | `#212529` | Teks utama |

Tipografi: `Inter` atau `Plus Jakarta Sans`, ukuran dasar 14px, heading 18–24px, font-weight 500 untuk heading (tidak bold tebal).

Komponen UI mengikuti gaya flat, border tipis (`border-neutral-200`), rounded `rounded-lg`, tanpa shadow berlebihan (`shadow-sm` saja pada card).

## 4. Struktur Halaman (Routes)

```
/                     → Dashboard utama (ringkasan gabungan)
/cabang/:nama         → Detail per cabang (Tegal / Kota / Margadana)
/upload               → Form upload PDF harian (admin)
/riwayat              → Tabel riwayat laporan harian + status ekstraksi
/login                → Login admin (jika ada autentikasi)
```

## 5. Komponen Dashboard Utama (`/`)

1. **Header** — logo, judul "Dashboard Pertumbuhan Keuangan", filter periode (date range picker), filter cabang (dropdown: Semua / Tegal / Kota / Margadana).
2. **Metric Cards (grid 4 kolom, responsif ke 2/1 kolom di mobile)**:
   - Laba s/d tanggal terkini (+ % mtm, warna sesuai naik/turun)
   - DPK bulan ini (+ % terhadap rencana)
   - LDR gabungan (+ % mtm)
   - Ekspansi kredit netto (+ vs rencana)
3. **Grafik Tren Harian** — line chart dual-axis: Laba (kiri) vs DPK (kanan), per tanggal dalam bulan berjalan. Toggle untuk memilih metrik lain (NPL, BOPO, ROA).
4. **Grafik Komposisi Kredit** — stacked bar: Kredit Produktif vs Konsumtif per cabang.
5. **Tabel Ringkasan per Cabang** — kolom: Nama Cabang, Laba (mtm %), DPK (Rencana/Realisasi %), LDR, NPL, status (badge hijau/merah berdasarkan threshold).
6. **Card per Cabang (3 kolom)** — ringkasan kecil tiap cabang dengan link "Lihat detail →" ke `/cabang/:nama`.

## 6. Halaman Detail Cabang (`/cabang/:nama`)

- Header dengan nama cabang dan filter periode.
- Metric cards khusus cabang (Laba, DPK, LDR, NPL, ROA, BOPO).
- Grafik tren historis (line chart) untuk Laba dan DPK.
- Tabel detail kolektibilitas (2A, 2B, 2C) dan rasio OS NPL.
- Tabel ekspansi kredit (rencana vs realisasi, produktif/konsumtif).

## 7. Halaman Upload (`/upload`)

- Form upload file PDF (drag & drop area).
- Setelah upload: tampilkan status proses ("Mengekstrak data...", "Berhasil disimpan", atau "Gagal — perlu input manual").
- Preview hasil ekstraksi dalam bentuk tabel sebelum konfirmasi simpan ke database (memungkinkan koreksi manual jika parser salah baca).
- Tombol "Simpan & Sinkron ke Google Sheet".

## 8. Halaman Riwayat (`/riwayat`)

- Tabel daftar laporan harian yang sudah diupload: Tanggal, Nama file, Waktu upload, Status (Sukses/Gagal/Perlu Review), tombol "Lihat" dan "Hapus".
- Pagination + filter rentang tanggal.

## 9. Skema Database (SQLite)

```sql
CREATE TABLE laporan_harian (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanggal DATE NOT NULL UNIQUE,
  file_pdf TEXT NOT NULL,
  status TEXT DEFAULT 'pending', -- pending | success | failed | review
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE detail_cabang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  laporan_id INTEGER NOT NULL REFERENCES laporan_harian(id) ON DELETE CASCADE,
  nama_cabang TEXT NOT NULL, -- Tegal | Kota | Margadana | Gabungan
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
  kol_2c REAL
);

CREATE INDEX idx_detail_laporan ON detail_cabang(laporan_id);
CREATE INDEX idx_detail_cabang_tanggal ON detail_cabang(nama_cabang);
```

## 10. API Endpoints (Express)

| Method | Endpoint | Deskripsi |
|---|---|---|
| POST | `/api/laporan/upload` | Upload PDF, trigger ekstraksi Python, simpan hasil |
| GET | `/api/laporan` | List riwayat laporan (pagination, filter tanggal) |
| GET | `/api/laporan/:id` | Detail satu laporan + semua cabang |
| GET | `/api/dashboard/summary` | Ringkasan terkini (metric cards) + filter cabang/periode |
| GET | `/api/dashboard/trend` | Data tren harian untuk grafik (metric, cabang, rentang tanggal) |
| PUT | `/api/laporan/:id` | Koreksi manual data hasil ekstraksi |
| DELETE | `/api/laporan/:id` | Hapus laporan |
| POST | `/api/sync/sheet` | Trigger sinkron manual ke Google Sheet |

## 11. Konfigurasi Threshold Status

Badge status (hijau/kuning/merah) pada tabel ringkasan per cabang ditentukan oleh ambang batas yang dapat disesuaikan, bukan hardcode di kode aplikasi. Disimpan dalam tabel `thresholds` agar bisa diubah manajemen tanpa deploy ulang.

```sql
CREATE TABLE thresholds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  metric TEXT NOT NULL,      -- npl_ratio | ldr | bopo | roa
  warning_min REAL,
  warning_max REAL,
  danger_min REAL,
  danger_max REAL
);
```

Contoh nilai awal: `npl_ratio` (warning > 3%, danger > 5%), `ldr` (warning > 100%, danger > 110%). Halaman admin sederhana disediakan untuk mengubah nilai-nilai ini.

## 12. Struktur Folder Proyek

```
project-root/
├── apps/
│   ├── web/                 # React + TS + Tailwind
│   │   ├── src/
│   │   │   ├── components/  # MetricCard, TrendChart, BranchCard, Table, etc.
│   │   │   ├── pages/        # Dashboard, BranchDetail, Upload, History
│   │   │   ├── lib/           # api client, types, utils
│   │   │   └── App.tsx
│   │   ├── tailwind.config.ts
│   │   └── index.html
│   └── api/                  # Express + TS
│       ├── src/
│       │   ├── routes/
│       │   ├── db/            # schema.sql, migrations
│       │   └── services/      # sheetSync.ts, pdfExtract.ts (calls Python)
│       └── data/app.db        # SQLite file
└── extractor/                 # Python pdfplumber script
    └── extract.py
```

## 13. Tahapan Pengembangan (Roadmap)

1. **Fase 1** — Setup project (Vite + Express + SQLite), skema DB, API dasar.
2. **Fase 2** — Script ekstraksi PDF (Python), endpoint upload + parsing + preview.
3. **Fase 3** — Dashboard utama (metric cards + grafik tren) dengan data dummy.
4. **Fase 4** — Halaman detail cabang & riwayat.
5. **Fase 5** — Integrasi Google Sheets sync.
6. **Fase 6** — Polish UI (tema biru Bank Jateng), responsif mobile, deployment.
