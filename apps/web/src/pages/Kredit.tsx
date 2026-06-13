import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';
import MetricCard from '../components/MetricCard';
import TrendChart from '../components/TrendChart';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const CABANG_LIST = ['Semua', 'Tegal', 'Kota', 'Margadana'];

const _fmt = (n: number | null | undefined) =>
  n != null ? Math.round(n).toLocaleString('id-ID') : '0';

const _fmtPct = (n: number | null | undefined, d = 1) =>
  n != null ? Number(n.toFixed(d)).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%' : '-';

export default function Kredit() {
  const [cabang, setCabang] = useState('Semua');
  const [periodeMulai, setPeriodeMulai] = useState('');
  const [periodeSelesai, setPeriodeSelesai] = useState('');

  const cabangParam = cabang === 'Semua' ? 'Gabungan' : cabang;

  const { data: summary } = useQuery({
    queryKey: ['kredit-summary', cabangParam, periodeMulai, periodeSelesai],
    queryFn: () => api.getKreditSummary(cabangParam, periodeMulai, periodeSelesai),
  });
  const { data: perbandinganMtm } = useQuery({
    queryKey: ['kredit-perbandingan-mtm'],
    queryFn: () => api.getKreditPerbandinganMtm(),
  });
  const { data: trend } = useQuery({
    queryKey: ['kredit-trend', cabangParam, periodeMulai, periodeSelesai],
    queryFn: () => api.getKreditTrend(cabangParam, periodeMulai, periodeSelesai),
  });
  const { data: rencana } = useQuery({
    queryKey: ['kredit-rencana'],
    queryFn: () => api.getKreditRencanaRealisasi(),
  });

  const s = summary?.data;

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
          title="Total Ekspansi Bruto"
          value={s?.total_bruto != null ? _fmt(s.total_bruto / 1e6) + ' M' : '-'}
        />
        <MetricCard
          title="Kredit Produktif"
          value={s?.kredit_produktif_bruto != null ? _fmt(s.kredit_produktif_bruto / 1e6) + ' M' : '-'}
          change={s?.pct_produktif != null ? Number(s.pct_produktif.toFixed(1)) : null}
          changeLabel="% dari total"
        />
        <MetricCard
          title="Kredit Konsumtif"
          value={s?.kredit_konsumtif_bruto != null ? _fmt(s.kredit_konsumtif_bruto / 1e6) + ' M' : '-'}
          change={s?.pct_konsumtif != null ? Number(s.pct_konsumtif.toFixed(1)) : null}
          changeLabel="% dari total"
        />
        <MetricCard
          title="Ekspansi Netto"
          value={s?.ekspansi_netto != null ? _fmt(s.ekspansi_netto / 1e6) + ' M' : '-'}
        />
      </div>

      <div>
        <h2 className="text-lg font-medium text-neutral-800 mb-3">Pertumbuhan mtm per Cabang (%)</h2>
        <div className="bg-white border border-neutral-200 rounded-lg shadow-sm p-4">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={(perbandinganMtm?.data || []).filter((r: any) => r.nama_cabang !== 'Gabungan')}
              layout="vertical"
              barSize={20}
              barGap={8}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} domain={[-100, 'dataMax + 10']} />
              <YAxis type="category" dataKey="nama_cabang" tick={{ fontSize: 12 }} width={90} />
              <Tooltip
                contentStyle={{
                  background: '#fff',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  fontSize: 13,
                }}
                formatter={(value: number) => `${value.toFixed(1)}%`}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="kredit_produktif_mtm_pct" name="Produktif" fill="#0077B6" />
              <Bar dataKey="kredit_konsumtif_mtm_pct" name="Konsumtif" fill="#F2A623" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-medium text-neutral-800 mb-3">Tren Harian Kredit</h2>
        <TrendChart
          data={trend?.data || []}
          lines={[
            { key: 'kredit_produktif_bruto', color: '#0077B6', name: 'Produktif' },
            { key: 'kredit_konsumtif_bruto', color: '#F2A623', name: 'Konsumtif' },
          ]}
        />
      </div>

      {rencana?.data && rencana.data.length > 0 && (
        <div>
          <h2 className="text-lg font-medium text-neutral-800 mb-3">Detail per Cabang</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-primary-100 text-neutral-700">
                  <th className="text-left px-3 py-2 font-medium">Cabang</th>
                  <th className="text-right px-3 py-2 font-medium">Produktif (Bruto)</th>
                  <th className="text-right px-3 py-2 font-medium">Konsumtif (Bruto)</th>
                  <th className="text-right px-3 py-2 font-medium">Total Bruto</th>
                  <th className="text-right px-3 py-2 font-medium">Run Off Prod</th>
                  <th className="text-right px-3 py-2 font-medium">Run Off Kons</th>
                  <th className="text-right px-3 py-2 font-medium">mtm% Prod</th>
                  <th className="text-right px-3 py-2 font-medium">mtm% Kons</th>
                </tr>
              </thead>
              <tbody>
                {rencana.data.map((row: any) => {
                  const total =
                    (row.kredit_produktif_bruto || 0) + (row.kredit_konsumtif_bruto || 0);
                  return (
                    <tr key={row.id} className="border-t border-neutral-200 hover:bg-neutral-50">
                      <td className="px-3 py-2 font-medium text-primary-700">{row.nama_cabang}</td>
                      <td className="px-3 py-2 text-right">
                        {row.kredit_produktif_bruto != null
                          ? _fmt(row.kredit_produktif_bruto / 1e6)
                          : '-'}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.kredit_konsumtif_bruto != null
                          ? _fmt(row.kredit_konsumtif_bruto / 1e6)
                          : '-'}
                      </td>
                      <td className="px-3 py-2 text-right font-medium">
                        {_fmt(total / 1e6)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.kredit_produktif_runoff != null
                          ? _fmt(row.kredit_produktif_runoff / 1e3) + ' jt'
                          : '-'}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.kredit_konsumtif_runoff != null
                          ? _fmt(row.kredit_konsumtif_runoff / 1e3) + ' jt'
                          : '-'}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.kredit_produktif_mtm_pct != null
                          ? _fmtPct(row.kredit_produktif_mtm_pct)
                          : '-'}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.kredit_konsumtif_mtm_pct != null
                          ? _fmtPct(row.kredit_konsumtif_mtm_pct)
                          : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {rencana?.data && rencana.data.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-neutral-200 rounded-lg shadow-sm p-4">
            <h3 className="text-base font-medium text-neutral-800 mb-3">Rencana vs Realisasi — Produktif</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-primary-100 text-neutral-700">
                  <th className="text-left px-2 py-1.5 font-medium">Cabang</th>
                  <th className="text-right px-2 py-1.5 font-medium">Rencana</th>
                  <th className="text-right px-2 py-1.5 font-medium">Realisasi</th>
                  <th className="text-right px-2 py-1.5 font-medium">%</th>
                </tr>
              </thead>
              <tbody>
                {rencana.data.map((row: any) => {
                  const pct =
                    row.kredit_produktif_rencana && row.kredit_produktif_rencana > 0
                      ? ((row.kredit_produktif_realisasi || 0) / row.kredit_produktif_rencana) * 100
                      : null;
                  return (
                    <tr key={row.id} className="border-t border-neutral-200">
                      <td className="px-2 py-1.5 font-medium">{row.nama_cabang}</td>
                      <td className="px-2 py-1.5 text-right">
                        {row.kredit_produktif_rencana != null
                          ? _fmt(row.kredit_produktif_rencana / 1e6)
                          : '-'}
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        {row.kredit_produktif_realisasi != null
                          ? _fmt(row.kredit_produktif_realisasi / 1e6)
                          : '-'}
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        {pct != null ? _fmtPct(pct) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-neutral-200 rounded-lg shadow-sm p-4">
            <h3 className="text-base font-medium text-neutral-800 mb-3">Rencana vs Realisasi — Konsumtif</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-primary-100 text-neutral-700">
                  <th className="text-left px-2 py-1.5 font-medium">Cabang</th>
                  <th className="text-right px-2 py-1.5 font-medium">Rencana</th>
                  <th className="text-right px-2 py-1.5 font-medium">Realisasi</th>
                  <th className="text-right px-2 py-1.5 font-medium">%</th>
                </tr>
              </thead>
              <tbody>
                {rencana.data.map((row: any) => {
                  const pct =
                    row.kredit_konsumtif_rencana && row.kredit_konsumtif_rencana > 0
                      ? ((row.kredit_konsumtif_realisasi || 0) / row.kredit_konsumtif_rencana) * 100
                      : null;
                  return (
                    <tr key={row.id} className="border-t border-neutral-200">
                      <td className="px-2 py-1.5 font-medium">{row.nama_cabang}</td>
                      <td className="px-2 py-1.5 text-right">
                        {row.kredit_konsumtif_rencana != null
                          ? _fmt(row.kredit_konsumtif_rencana / 1e6)
                          : '-'}
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        {row.kredit_konsumtif_realisasi != null
                          ? _fmt(row.kredit_konsumtif_realisasi / 1e6)
                          : '-'}
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        {pct != null ? _fmtPct(pct) : '-'}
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
