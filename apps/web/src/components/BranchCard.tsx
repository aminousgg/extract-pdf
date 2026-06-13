import { Link } from 'react-router-dom';

interface BranchCardProps {
  nama: string;
  laba: number | null;
  labaMtm: number | null;
  dpkPct: number | null;
  ldr: number | null;
  npl: number | null;
}

export default function BranchCard({ nama, laba, labaMtm, dpkPct, ldr, npl }: BranchCardProps) {
  const labaColor = labaMtm !== null && labaMtm >= 0 ? 'text-success' : 'text-danger';

  return (
    <div className="bg-white border border-neutral-200 rounded-lg shadow-sm p-4">
      <h3 className="text-base font-medium text-primary-700 mb-3">{nama}</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-neutral-500">Laba</span>
          <span className="font-medium">
            {laba !== null ? laba.toLocaleString() : '-'}
            {labaMtm !== null && (
              <span className={`ml-1 text-xs ${labaColor}`}>
                ({labaMtm > 0 ? '+' : ''}{labaMtm}%)
              </span>
            )}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-neutral-500">DPK %</span>
          <span className="font-medium">{dpkPct !== null ? `${dpkPct}%` : '-'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-neutral-500">LDR</span>
          <span className="font-medium">{ldr !== null ? `${ldr}%` : '-'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-neutral-500">NPL</span>
          <span className="font-medium">{npl !== null ? `${npl}%` : '-'}</span>
        </div>
      </div>
      <Link
        to={`/cabang/${nama.toLowerCase()}`}
        className="mt-3 inline-block text-sm text-primary-500 hover:text-primary-600 font-medium"
      >
        Lihat detail &rarr;
      </Link>
    </div>
  );
}
