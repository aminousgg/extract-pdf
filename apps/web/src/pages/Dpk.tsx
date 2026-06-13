import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';
import MetricCard from '../components/MetricCard';
import TrendChart from '../components/TrendChart';

const CABANG_LIST = ['Semua', 'Tegal', 'Kota', 'Margadana'];

const _fmt = (n: number | null | undefined) =>
  n != null ? Math.round(n).toLocaleString('id-ID') : '-';

const _fmtPct = (n: number | null | undefined, d = 1) =>
  n != null ? Number(n.toFixed(d)).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%' : '-';

export default function Dpk() {
  const [cabang, setCabang] = useState('Semua');
  const [periodeMulai, setPeriodeMulai] = useState('');
  const [periodeSelesai, setPeriodeSelesai] = useState('');

  const cabangParam = cabang === 'Semua' ? 'Gabungan' : cabang;

  const { data: summary } = useQuery({
    queryKey: ['dpk-summary', cabangParam, periodeMulai, periodeSelesai],
    queryFn: () => api.getDashboardSummary(cabangParam, periodeMulai, periodeSelesai),
  });
  const { data: trend } = useQuery({
    queryKey: ['dpk-trend', cabangParam, periodeMulai, periodeSelesai],
    queryFn: () => api.getDashboardTrend('dpk', cabangParam, periodeMulai, periodeSelesai),
  });
  const { data: branchTable } = useQuery({
    queryKey: ['dpk-branch-table'],
    queryFn: () => api.getBranchTable(),
  });

  const s = summary?.data;

  const selisih = s?.dpk_realisasi != null && s?.dpk_rencana != null
    ? s.dpk_realisasi - s.dpk_rencana
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <select
          className="border border-neutral-200 rounded-lg px-3 py-1.5 text-sm bg-white"
          value={cabang}
          onChange={(e) => setCabang(e.target.value)}
        >
          {CABANG_LIST.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input
          type="date"
          className="border border-neutral-200 rounded-lg px-3 py-1.5 text-sm"
          value={periodeMulai}
          onChange={(e) => setPeriodeMulai(e.target.value)}
        />
        <input
          type="date"
          className="border border-neutral-200 rounded-lg px-3 py-1.5 text-sm"
          value={periodeSelesai}
          onChange={(e) => setPeriodeSelesai(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Rencana DPK"
          value={s?.dpk_rencana != null ? 'Rp ' + _fmt(s.dpk_rencana / 1e6) + ' m' : '-'}
        />
        <MetricCard
          title="Realisasi DPK"
          value={s?.dpk_realisasi != null ? 'Rp ' + _fmt(s.dpk_realisasi / 1e6) + ' m' : '-'}
        />
        <MetricCard
          title="% Realisasi"
          value={s?.dpk_pct != null ? _fmtPct(s.dpk_pct) : '-'}
        />
        <MetricCard
          title="Lebih / Kurang"
          value={selisih != null ? 'Rp ' + _fmt(selisih / 1e6) + ' m' : '-'}
          variant={selisih != null && selisih >= 0 ? 'positive' : selisih != null && selisih < 0 ? 'negative' : undefined}
        />
      </div>

      <div>
        <h2 className="text-lg font-medium text-neutral-800 mb-3">Tren Harian DPK</h2>
        <TrendChart
          data={trend?.data || []}
          lines={[
            { key: 'dpk', color: '#1D9E75', name: 'DPK' },
          ]}
        />
      </div>

      {branchTable?.data && branchTable.data.length > 0 && (
        <div>
          <h2 className="text-lg font-medium text-neutral-800 mb-3">Detail per Cabang</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-primary-100 text-neutral-700">
                  <th className="text-left px-3 py-2 font-medium">Cabang</th>
                  <th className="text-right px-3 py-2 font-medium">Rencana</th>
                  <th className="text-right px-3 py-2 font-medium">Realisasi</th>
                  <th className="text-right px-3 py-2 font-medium">%</th>
                  <th className="text-right px-3 py-2 font-medium">Lebih/Kurang</th>
                </tr>
              </thead>
              <tbody>
                {branchTable.data.map((row: any) => {
                  const sel = row.dpk_realisasi != null && row.dpk_rencana != null
                    ? row.dpk_realisasi - row.dpk_rencana
                    : null;
                  return (
                    <tr key={row.id} className="border-t border-neutral-200 hover:bg-neutral-50">
                      <td className="px-3 py-2 font-medium text-primary-700">{row.nama_cabang}</td>
                      <td className="px-3 py-2 text-right">
                        {row.dpk_rencana != null ? 'Rp ' + _fmt(row.dpk_rencana / 1e6) + ' m' : '-'}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.dpk_realisasi != null ? 'Rp ' + _fmt(row.dpk_realisasi / 1e6) + ' m' : '-'}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.dpk_pct != null ? _fmtPct(row.dpk_pct) : '-'}
                      </td>
                      <td className={`px-3 py-2 text-right font-medium ${sel != null && sel >= 0 ? 'text-success' : sel != null && sel < 0 ? 'text-danger' : ''}`}>
                        {sel != null ? 'Rp ' + _fmt(sel / 1e6) + ' m' : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
