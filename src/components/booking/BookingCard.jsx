import { Link } from 'react-router-dom'
import StatusBadge from '../ui/StatusBadge'
import Button from '../ui/Button'
import { formatDateTime } from '../../utils/format'
import HairColorSwatch from './HairColorSwatch'
import BookingTotal from './BookingTotal'

/** Booking card from the Figma customer dashboard. */
export default function BookingCard({ a, onCancel, detailsTo }) {
  const canCancel = onCancel && ['pending', 'confirmed'].includes(a.status)
  return (
    <article className="card rounded-xl bg-raised/70 p-4 shadow-lg shadow-black/30">
      <header className="flex flex-col gap-2 border-b border-orange/30 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-lg font-semibold text-cream">{a.service_names}</h3>
        <p className="text-xs text-muted">Date and time booked: <span className="font-semibold text-cream">{formatDateTime(a.created_at)}</span></p>
        <p className="flex items-center gap-2 text-xs text-muted">Status: <StatusBadge status={a.status} /></p>
      </header>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
          <dt className="text-muted">Schedule:</dt><dd className="font-semibold">{formatDateTime(a.start_at)}</dd>
          <dt className="text-muted">Stylist:</dt><dd className="font-semibold">{a.employee_name}</dd>
          {a.hairstyle_name && <><dt className="text-muted">Hairstyle:</dt><dd>{a.hairstyle_name}</dd></>}
          {a.hair_color_name && <><dt className="text-muted">Hair color:</dt><dd><HairColorSwatch name={a.hair_color_name} hex={a.hair_color_hex} /></dd></>}
          <dt className="text-muted">Total Cost:</dt>
          <dd className="flex items-center gap-2 font-semibold"><BookingTotal a={a} /> <StatusBadge status={a.payment_status} /></dd>
        </dl>
        <div className="flex gap-2">
          {detailsTo && <Link to={detailsTo}><Button variant="outline" size="sm">Details</Button></Link>}
          {canCancel && <Button variant="danger" size="sm" onClick={() => onCancel(a)}>Cancel</Button>}
        </div>
      </div>
      {a.status_reason && ['rejected', 'cancelled'].includes(a.status) && <p className="mt-2 text-xs text-red-300">Reason: {a.status_reason}</p>}
    </article>
  )
}
