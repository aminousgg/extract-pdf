import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';
import MetricCard from '../components/MetricCard';
import TrendChart from '../components/TrendChart';

const _fmt = (n: number | null | undefined) =>
  n != null ? Math.round(n).toLocaleString('id-ID') : '-';

export default function BranchDetail() {
  const { nama } = useParams<{ nama: string }>();
  const cabang = nama ? nama.charAt(0).toUpperCase() + nama.slice(1) : '';

  const { data: summary } = useQuery({
    queryKey: ['summary', cabang],
    queryFn: () => api.getDashboardSummary(cabang),
    enabled: !!cabang,
  });

  const { data: trend } = useQuery({
    queryKey: ['trend', 'laba', cabang],
    queryFn: () => api.getDashboardTrend('laba', cabang),
    enabled: !!cabang,
  });

  const { data: trendDpk } = useQuery({
    queryKey: ['trend', 'dpk', cabang],
    queryFn: () => api.getDashboardTrend('dpk', cabang),
    enabled: !!cabang,
  });

  const s = summary?.data;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-medium text-primary-700">Cabang {cabang}</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <MetricCard
          title="Laba"
          value={s?.laba != null ? _fmt(s.laba) : '-'}
          change={s?.laba_mtm_pct}
          changeLabel="mtm"
          variant={s?.laba_mtm_pct >= 0 ? 'positive' : 'negative'}
        />
        <MetricCard
          title="DPK"
          value={s?.dpk_pct != null ? `${s.dpk_pct}%` : '-'}
          subtitle={s?.dpk_realisasi ? `Rp ${_fmt(s.dpk_realisasi / 1e6)} jt` : undefined}
        />
        <MetricCard
          title="LDR"
          value={s?.ldr != null ? `${s.ldr}%` : '-'}
          change={s?.ldr_mtm_pct}
          changeLabel="mtm"
        />
        <MetricCard
          title="NPL"
          value={s?.npl_ratio != null ? `${s.npl_ratio}%` : '-'}
        />
        <MetricCard
          title="ROA"
          value={s?.roa != null ? `${s.roa}%` : '-'}
        />
        <MetricCard
          title="BOPO"
          value={s?.bopo != null ? `${s.bopo}%` : '-'}
        />
      </div>

      <div>
        <h3 className="text-base font-medium text-neutral-800 mb-2">Tren Laba</h3>
        <TrendChart
          data={trend?.data || []}
          lines={[{ key: 'laba', color: '#0077B6', name: 'Laba' }]}
        />
      </div>

      <div>
        <h3 className="text-base font-medium text-neutral-800 mb-2">Tren DPK</h3>
        <TrendChart
          data={trendDpk?.data || []}
          lines={[{ key: 'dpk', color: '#1D9E75', name: 'DPK' }]}
        />
      </div>

      {s && (
        <div className="bg-white border border-neutral-200 rounded-lg shadow-sm p-4">
          <h3 className="text-base font-medium text-neutral-800 mb-3">Kolektibilitas & Ekspansi</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm font-medium text-neutral-500 mb-2">Kolektibilitas</p>
              <table className="w-full text-sm">
                <tbody>
                  <tr className="border-t border-neutral-200">
                    <td className="py-1.5 text-neutral-500">2A</td>
                    <td className="py-1.5 text-right font-medium">{_fmt(s.kol_2a)}</td>
                  </tr>
                  <tr className="border-t border-neutral-200">
                    <td className="py-1.5 text-neutral-500">2B</td>
                    <td className="py-1.5 text-right font-medium">{_fmt(s.kol_2b)}</td>
                  </tr>
                  <tr className="border-t border-neutral-200">
                    <td className="py-1.5 text-neutral-500">2C</td>
                    <td className="py-1.5 text-right font-medium">{_fmt(s.kol_2c)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-500 mb-2">Ekspansi Kredit</p>
              <table className="w-full text-sm">
                <tbody>
                  <tr className="border-t border-neutral-200">
                    <td className="py-1.5 text-neutral-500">Produktif Bruto</td>
                    <td className="py-1.5 text-right font-medium">
                      {_fmt(s.kredit_produktif_bruto)}
                    </td>
                  </tr>
                  <tr className="border-t border-neutral-200">
                    <td className="py-1.5 text-neutral-500">Konsumtif Bruto</td>
                    <td className="py-1.5 text-right font-medium">
                      {_fmt(s.kredit_konsumtif_bruto)}
                    </td>
                  </tr>
                  <tr className="border-t border-neutral-200">
                    <td className="py-1.5 text-neutral-500">Ekspansi Netto</td>
                    <td className="py-1.5 text-right font-medium">
                      {_fmt(s.ekspansi_netto)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
