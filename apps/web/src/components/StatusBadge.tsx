interface StatusBadgeProps {
  status: 'safe' | 'warning' | 'danger' | string;
  label?: string;
}

const colors: Record<string, string> = {
  safe: 'bg-green-100 text-green-800',
  warning: 'bg-yellow-100 text-yellow-800',
  danger: 'bg-red-100 text-red-800',
  success: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  pending: 'bg-yellow-100 text-yellow-800',
  review: 'bg-blue-100 text-blue-800',
};

export default function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
        colors[status] || 'bg-neutral-100 text-neutral-600'
      }`}
    >
      {label || status}
    </span>
  );
}
