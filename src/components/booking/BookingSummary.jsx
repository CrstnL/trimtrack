import { useBooking } from '../../context/BookingContext'
import useAsync from '../../hooks/useAsync'
import { discountFor, getMyActivePromo } from '../../services/promos'
import { formatDate, formatDuration, formatPeso, formatTime } from '../../utils/format'

/** Right-hand "BOOKING SUMMARY" panel from Figma; updates live as the customer chooses. */
export default function BookingSummary() {
  const { booking, totals } = useBooking()
  const { data: promo } = useAsync(getMyActivePromo)
  const discount = discountFor(totals.amount, promo)
  const rows = [
    ['Services', booking.services.map((s) => s.name).join(', ') || '---'],
    ['Hairstyle', booking.hairstyle?.name || '---'],
    ...(totals.needsColor ? [['Hair color', booking.hairColor?.name || '---']] : []),
    ['Hair length', booking.hairLength ? booking.hairLength[0].toUpperCase() + booking.hairLength.slice(1) : '---'],
    ['Stylist', booking.stylist?.full_name || '---'],
    ['Date', booking.startAt ? formatDate(booking.startAt) : '---'],
    ['Time', booking.startAt ? formatTime(booking.startAt) : '---'],
    ['Duration', totals.minutes ? formatDuration(totals.minutes) : '---'],
  ]
  return (
    <aside className="card h-fit rounded-xl bg-raised/80 p-5 lg:sticky lg:top-24">
      <h2 className="mb-4 font-display text-2xl tracking-wide text-cream">BOOKING SUMMARY</h2>
      <dl className="divide-y divide-orange/20 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2.5">
            <dt className="text-cream/90">{k}</dt>
            <dd className="text-right text-muted">{v}</dd>
          </div>
        ))}
        {discount > 0 && (
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-emerald-300">Welcome-back {Number(promo.discount_percent)}% off</dt>
            <dd className="text-right text-emerald-300">−{formatPeso(discount)}</dd>
          </div>
        )}
        <div className="flex items-center justify-between py-3">
          <dt className="text-cream/90">Total</dt>
          <dd className="font-display text-2xl tracking-wide text-cream">{formatPeso(totals.amount - discount)}</dd>
        </div>
      </dl>
    </aside>
  )
}
