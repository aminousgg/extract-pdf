interface MetricCardProps {
  title: string;
  value: string | number | null;
  subtitle?: string;
  change?: number | null;
  changeLabel?: string;
  variant?: 'neutral' | 'positive' | 'negative';
}

export default function MetricCard({
  title,
  value,
  subtitle,
  change,
  changeLabel,
  variant = 'neutral',
}: MetricCardProps) {
  const changeColor =
    variant === 'positive'
      ? 'text-success'
      : variant === 'negative'
        ? 'text-danger'
        : 'text-neutral-600';

  return (
    <div className="bg-white border border-neutral-200 rounded-lg shadow-sm p-4">
      <p className="text-sm text-neutral-500 mb-1">{title}</p>
      <p className="text-2xl font-semibold text-neutral-800">
        {value !== null && value !== undefined ? value : '-'}
      </p>
      {(subtitle || change !== null) && (
        <div className="flex items-center gap-2 mt-1">
          {change !== null && change !== undefined && (
            <span className={`text-sm font-medium ${changeColor}`}>
              {change > 0 ? '+' : ''}
              {change}%
            </span>
          )}
          {changeLabel && <span className="text-xs text-neutral-400">{changeLabel}</span>}
          {subtitle && !changeLabel && (
            <span className="text-xs text-neutral-400">{subtitle}</span>
          )}
        </div>
      )}
    </div>
  );
}
