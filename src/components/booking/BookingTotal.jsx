import { formatPeso } from '../../utils/format'

/** Booking total; when a welcome-back discount was applied, shows the old price crossed out. */
export default function BookingTotal({ a }) {
  const discount = Number(a?.discount_amount ?? 0)
  if (!discount) return <span>{formatPeso(a?.total_amount)}</span>
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <s className="text-xs font-normal text-muted">{formatPeso(a.total_amount)}</s>
      <span>{formatPeso(Number(a.total_amount) - discount)}</span>
      <span className="text-xs font-normal text-emerald-300">−{formatPeso(discount)} welcome-back discount</span>
    </span>
  )
}
