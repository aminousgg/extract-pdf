const BASE = '/api';

async function fetcher<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export const api = {
  getLaporan: (page = 1, limit = 20, tanggalMulai?: string, tanggalSelesai?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (tanggalMulai) params.set('tanggal_mulai', tanggalMulai);
    if (tanggalSelesai) params.set('tanggal_selesai', tanggalSelesai);
    return fetcher<any>(`/laporan?${params}`);
  },

  getLaporanById: (id: number) => fetcher<any>(`/laporan/${id}`),

  uploadLaporan: async (file: File, tanggal: string) => {
    const form = new FormData();
    form.append('pdf', file);
    form.append('tanggal', tanggal);
    const res = await fetch(`${BASE}/laporan/upload`, { method: 'POST', body: form });
    if (!res.ok) throw new Error('Upload failed');
    return res.json();
  },

  updateLaporan: (id: number, details: any[]) =>
    fetcher<any>(`/laporan/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ details }),
    }),

  deleteLaporan: (id: number) =>
    fetcher<any>(`/laporan/${id}`, { method: 'DELETE' }),

  getDashboardSummary: (cabang?: string, tanggalMulai?: string, tanggalSelesai?: string) => {
    const params = new URLSearchParams();
    if (cabang) params.set('cabang', cabang);
    if (tanggalMulai) params.set('tanggal_mulai', tanggalMulai!);
    if (tanggalSelesai) params.set('tanggal_selesai', tanggalSelesai!);
    return fetcher<any>(`/dashboard/summary?${params}`);
  },

  getDashboardTrend: (metric?: string, cabang?: string, tanggalMulai?: string, tanggalSelesai?: string) => {
    const params = new URLSearchParams();
    if (metric) params.set('metric', metric);
    if (cabang) params.set('cabang', cabang);
    if (tanggalMulai) params.set('tanggal_mulai', tanggalMulai!);
    if (tanggalSelesai) params.set('tanggal_selesai', tanggalSelesai!);
    return fetcher<any>(`/dashboard/trend?${params}`);
  },

  getBranchTable: () => fetcher<any>('/dashboard/branch-table'),

  getKreditSummary: (cabang?: string, tanggalMulai?: string, tanggalSelesai?: string) => {
    const params = new URLSearchParams();
    if (cabang) params.set('cabang', cabang);
    if (tanggalMulai) params.set('tanggal_mulai', tanggalMulai!);
    if (tanggalSelesai) params.set('tanggal_selesai', tanggalSelesai!);
    return fetcher<any>(`/kredit/summary?${params}`);
  },

  getKreditPerbandinganMtm: () => fetcher<any>('/kredit/perbandingan-mtm'),

  getKreditTrend: (cabang?: string, tanggalMulai?: string, tanggalSelesai?: string) => {
    const params = new URLSearchParams();
    if (cabang) params.set('cabang', cabang);
    if (tanggalMulai) params.set('tanggal_mulai', tanggalMulai!);
    if (tanggalSelesai) params.set('tanggal_selesai', tanggalSelesai!);
    return fetcher<any>(`/kredit/trend?${params}`);
  },

  getKreditRencanaRealisasi: () => fetcher<any>('/kredit/rencana-realisasi'),
};
