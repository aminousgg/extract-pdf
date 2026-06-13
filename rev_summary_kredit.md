# Spesifikasi Tambahan — Halaman Summary Kredit

## 1. Tujuan

Halaman terpisah yang menampilkan ringkasan pertumbuhan kredit, dipecah berdasarkan jenis kredit (**Produktif** dan **Konsumtif**), per cabang dan gabungan — terpisah dari dashboard utama agar lebih fokus untuk analisis kredit.

## 2. Route

```
/kredit   → Halaman Summary Kredit
```

Tambahkan menu "Summary Kredit" pada sidebar/navigasi utama, sejajar dengan menu Dashboard, Riwayat, dan Upload.

## 3. Komponen Halaman

1. **Filter** — periode (date range) dan cabang (Semua / Tegal / Kota / Margadana), sama seperti dashboard utama.

2. **Metric Cards (grid)**:
   - Total ekspansi kredit bruto (gabungan)
   - Ekspansi kredit produktif (+ % terhadap total)
   - Ekspansi kredit konsumtif (+ % terhadap total)
   - Ekspansi kredit netto (realisasi - revolving)

3. **Grafik Perbandingan Pertumbuhan mtm per Cabang (horizontal bar)** — sumbu Y: nama cabang, sumbu X: % mtm, dua segmen warna untuk Produktif dan Konsumtif. Menampilkan cabang mana yang tumbuh/turun paling signifikan untuk masing-masing jenis kredit.

4. **Grafik Tren Harian Kredit (line chart)** — dua garis terpisah: Kredit Produktif dan Kredit Konsumtif, per tanggal dalam bulan berjalan. Toggle untuk memilih cabang atau gabungan.

5. **Tabel Detail per Cabang**

| Cabang | Kredit Produktif (Bruto) | Kredit Konsumtif (Bruto) | Total Bruto | Run Off/Hari (Produktif) | Run Off/Hari (Konsumtif) | mtm % Produktif | mtm % Konsumtif |
|---|---|---|---|---|---|---|---|
| Tegal | ... | ... | ... | ... | ... | ... | ... |
| Kota | ... | ... | ... | ... | ... | ... | ... |
| Margadana | ... | ... | ... | ... | ... | ... | ... |
| **Gabungan** | ... | ... | ... | ... | ... | ... | ... |

6. **Tabel Rencana vs Realisasi Kredit** — kolom: Cabang, Rencana, Realisasi, % Realisasi, Lebih/Kurang — terpisah untuk Produktif dan Konsumtif (dua tabel atau tab toggle).

## 4. Penyesuaian Skema Database

Tabel `detail_cabang` sudah memiliki kolom `kredit_produktif_bruto` dan `kredit_konsumtif_bruto`. Tambahkan kolom berikut untuk mendukung halaman ini:

```sql
ALTER TABLE detail_cabang ADD COLUMN kredit_produktif_mtm_pct REAL;
ALTER TABLE detail_cabang ADD COLUMN kredit_konsumtif_mtm_pct REAL;
ALTER TABLE detail_cabang ADD COLUMN kredit_produktif_runoff REAL;
ALTER TABLE detail_cabang ADD COLUMN kredit_konsumtif_runoff REAL;
ALTER TABLE detail_cabang ADD COLUMN kredit_produktif_rencana REAL;
ALTER TABLE detail_cabang ADD COLUMN kredit_konsumtif_rencana REAL;
ALTER TABLE detail_cabang ADD COLUMN kredit_produktif_realisasi REAL;
ALTER TABLE detail_cabang ADD COLUMN kredit_konsumtif_realisasi REAL;
```

## 5. API Endpoint Tambahan

| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/api/kredit/summary` | Ringkasan metric cards (filter cabang & periode) |
| GET | `/api/kredit/perbandingan-mtm` | Data perbandingan mtm % produktif vs konsumtif per cabang (untuk horizontal bar) |
| GET | `/api/kredit/trend` | Data tren harian produktif vs konsumtif (untuk line chart) |
| GET | `/api/kredit/rencana-realisasi` | Data rencana vs realisasi per cabang, per jenis kredit |

## 6. Catatan UI

Mengikuti tema yang sudah ditetapkan (biru Bank Jateng): warna `primary-500` (#0077B6) untuk Kredit Produktif, dan `accent-amber` (#F2A623) atau `primary-200` untuk Kredit Konsumtif pada grafik — pastikan ada legend yang jelas dan pembeda non-warna (misalnya pola hatching pada bar) untuk aksesibilitas.
