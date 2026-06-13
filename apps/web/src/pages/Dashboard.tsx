import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';
import MetricCard from '../components/MetricCard';
import TrendChart from '../components/TrendChart';
import BranchCard from '../components/BranchCard';
import StatusBadge from '../components/StatusBadge';

const CABANG_LIST = ['Semua', 'Tegal', 'Kota', 'Margadana'];
const METRIC_OPTIONS = ['laba', 'dpk', 'npl', 'bopo', 'roa'];

export default function Dashboard() {
  const [cabang, setCabang] = useState('Semua');
  const [metric, setMetric] = useState('laba');
  const [periodeMulai, setPeriodeMulai] = useState('');
  const [periodeSelesai, setPeriodeSelesai] = useState('');

  const cabangParam = cabang === 'Semua' ? 'Gabungan' : cabang;

  const { data: summary } = useQuery({
    queryKey: ['summary', cabangParam, periodeMulai, periodeSelesai],
    queryFn: () => api.getDashboardSummary(cabangParam, periodeMulai, periodeSelesai),
  });

  const { data: trend } = useQuery({
    queryKey: ['trend', metric, cabangParam, periodeMulai, periodeSelesai],
    queryFn: () => api.getDashboardTrend(metric, cabangParam, periodeMulai, periodeSelesai),
  });

  const { data: branchTable } = useQuery({
    queryKey: ['branch-table'],
    queryFn: () => api.getBranchTable(),
  });

  const s = summary?.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
          placeholder="Tanggal mulai"
        />
        <input
          type="date"
          className="border border-neutral-200 rounded-lg px-3 py-1.5 text-sm"
          value={periodeSelesai}
          onChange={(e) => setPeriodeSelesai(e.target.value)}
          placeholder="Tanggal selesai"
        />
      </div>
        {s?.tanggal && (
          <span className="text-sm text-neutral-500 font-medium">
            Data per: {s.tanggal}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Laba s/d Terkini"
          value={s?.laba !== null && s?.laba !== undefined ? s.laba.toLocaleString() : '-'}
          change={s?.laba_mtm_pct}
          changeLabel="mtm"
          variant={s?.laba_mtm_pct >= 0 ? 'positive' : 'negative'}
        />
        <MetricCard
          title="DPK Bulan Ini"
          value={s?.dpk_pct != null ? `${s.dpk_pct}%` : '-'}
          subtitle={s?.dpk_realisasi ? `Rp ${(s.dpk_realisasi / 1e6).toFixed(0)}jt` : undefined}
        />
        <MetricCard
          title="LDR"
          value={s?.ldr != null ? `${s.ldr}%` : '-'}
          change={s?.ldr_mtm_pct}
          changeLabel="mtm"
        />
        <MetricCard
          title="Ekspansi Kredit Netto"
          value={s?.ekspansi_netto != null ? s.ekspansi_netto.toLocaleString() : '-'}
        />
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-lg font-medium text-neutral-800">Tren Harian</h2>
          <select
            className="border border-neutral-200 rounded-lg px-2 py-1 text-sm bg-white"
            value={metric}
            onChange={(e) => setMetric(e.target.value)}
          >
            {METRIC_OPTIONS.map((m) => (
              <option key={m} value={m}>{m.toUpperCase()}</option>
            ))}
          </select>
        </div>
        <TrendChart
          data={trend?.data || []}
          lines={[
            { key: 'laba', color: '#0077B6', name: 'Laba' },
            { key: 'dpk', color: '#1D9E75', name: 'DPK', yAxisId: 'right' },
          ]}
        />
      </div>

      {branchTable?.data && branchTable.data.length > 0 && (
        <div>
          <h2 className="text-lg font-medium text-neutral-800 mb-3">
            Ringkasan per Cabang
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-primary-100 text-neutral-700">
                  <th className="text-left px-3 py-2 font-medium">Cabang</th>
                  <th className="text-right px-3 py-2 font-medium">Laba</th>
                  <th className="text-right px-3 py-2 font-medium">mtm %</th>
                  <th className="text-right px-3 py-2 font-medium">DPK %</th>
                  <th className="text-right px-3 py-2 font-medium">LDR</th>
                  <th className="text-right px-3 py-2 font-medium">NPL</th>
                  <th className="text-center px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {branchTable.data.map((row: any) => (
                  <tr key={row.id} className="border-t border-neutral-200 hover:bg-neutral-50">
                    <td className="px-3 py-2 font-medium text-primary-700">{row.nama_cabang}</td>
                    <td className="px-3 py-2 text-right">
                      {row.laba !== null ? row.laba.toLocaleString() : '-'}
                    </td>
                    <td className={`px-3 py-2 text-right ${row.laba_mtm_pct >= 0 ? 'text-success' : 'text-danger'}`}>
                      {row.laba_mtm_pct !== null ? `${row.laba_mtm_pct > 0 ? '+' : ''}${row.laba_mtm_pct}%` : '-'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {row.dpk_pct !== null ? `${row.dpk_pct}%` : '-'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {row.ldr !== null ? `${row.ldr}%` : '-'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {row.npl_ratio !== null ? `${row.npl_ratio}%` : '-'}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <StatusBadge status={row.status_npl} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-medium text-neutral-800 mb-3">Cabang</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {['Tegal', 'Kota', 'Margadana'].map((nama) => {
            const row = branchTable?.data?.find(
              (r: any) => r.nama_cabang.toLowerCase() === nama.toLowerCase()
            );
            return (
              <BranchCard
                key={nama}
                nama={nama}
                laba={row?.laba ?? null}
                labaMtm={row?.laba_mtm_pct ?? null}
                dpkPct={row?.dpk_pct ?? null}
                ldr={row?.ldr ?? null}
                npl={row?.npl_ratio ?? null}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
