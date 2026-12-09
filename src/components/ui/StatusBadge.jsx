import { STATUS_LABELS, STATUS_STYLES } from '../../constants/statuses'

export default function StatusBadge({ status, className = '' }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded border px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[status] ?? 'border-zinc-500 text-zinc-300'} ${className}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}
