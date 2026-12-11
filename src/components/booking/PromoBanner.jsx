import { Link } from 'react-router-dom'
import { Gift } from 'lucide-react'
import Button from '../ui/Button'
import { formatDate } from '../../utils/format'

/** "We miss you" banner for customers who have an unused welcome-back discount. */
export default function PromoBanner({ promo, showButton = true }) {
  if (!promo) return null
  const pct = Number(promo.discount_percent)
  return (
    <div className="card mb-6 flex flex-col gap-3 border-emerald-400/60 bg-emerald-400/10 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Gift className="mt-0.5 shrink-0 text-emerald-300" size={22} />
        <div>
          <p className="font-semibold text-cream">We miss you! Enjoy {pct}% off your next booking.</p>
          <p className="text-sm text-muted">Applied automatically when you book. Valid until {formatDate(promo.expires_at)}. Code {promo.code}.</p>
        </div>
      </div>
      {showButton && <Link to="/book" className="shrink-0"><Button size="sm">Book now</Button></Link>}
    </div>
  )
}
