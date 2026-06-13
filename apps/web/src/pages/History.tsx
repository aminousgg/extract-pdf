import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';
import StatusBadge from '../components/StatusBadge';

export default function History() {
  const [page, setPage] = useState(1);
  const [tanggalMulai, setTanggalMulai] = useState('');
  const [tanggalSelesai, setTanggalSelesai] = useState('');
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['laporan', page, tanggalMulai, tanggalSelesai],
    queryFn: () => api.getLaporan(page, 20, tanggalMulai, tanggalSelesai),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteLaporan(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['laporan'] }),
  });

  const laporanList = data?.data || [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-medium text-primary-700">Riwayat Laporan</h2>

      <div className="flex flex-wrap gap-3">
        <input
          type="date"
          className="border border-neutral-200 rounded-lg px-3 py-1.5 text-sm"
          value={tanggalMulai}
          onChange={(e) => { setTanggalMulai(e.target.value); setPage(1); }}
        />
        <input
          type="date"
          className="border border-neutral-200 rounded-lg px-3 py-1.5 text-sm"
          value={tanggalSelesai}
          onChange={(e) => { setTanggalSelesai(e.target.value); setPage(1); }}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-primary-100 text-neutral-700">
              <th className="text-left px-3 py-2 font-medium">Tanggal</th>
              <th className="text-left px-3 py-2 font-medium">File</th>
              <th className="text-left px-3 py-2 font-medium">Waktu Upload</th>
              <th className="text-center px-3 py-2 font-medium">Status</th>
              <th className="text-center px-3 py-2 font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {laporanList.map((l: any) => (
              <tr key={l.id} className="border-t border-neutral-200 hover:bg-neutral-50">
                <td className="px-3 py-2">{l.tanggal}</td>
                <td className="px-3 py-2 text-neutral-500">{l.file_pdf}</td>
                <td className="px-3 py-2 text-neutral-500">
                  {new Date(l.uploaded_at).toLocaleString('id-ID')}
                </td>
                <td className="px-3 py-2 text-center">
                  <StatusBadge status={l.status} />
                </td>
                <td className="px-3 py-2 text-center space-x-2">
                  <button
                    className="text-primary-500 hover:text-primary-600 text-xs font-medium"
                    onClick={() => window.open(`/api/laporan/${l.id}`, '_blank')}
                  >
                    Lihat
                  </button>
                  <button
                    className="text-danger hover:text-red-700 text-xs font-medium"
                    onClick={() => {
                      if (confirm('Hapus laporan ini?')) deleteMutation.mutate(l.id);
                    }}
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
            {laporanList.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-8 text-neutral-400">
                  Belum ada data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            className="px-3 py-1 text-sm border border-neutral-200 rounded-lg disabled:opacity-40"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            &lt;
          </button>
          <span className="text-sm text-neutral-500">
            {pagination.page} / {pagination.totalPages}
          </span>
          <button
            className="px-3 py-1 text-sm border border-neutral-200 rounded-lg disabled:opacity-40"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage(page + 1)}
          >
            &gt;
          </button>
        </div>
      )}
    </div>
  );
}
