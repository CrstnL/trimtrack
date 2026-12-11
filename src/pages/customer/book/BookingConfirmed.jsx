import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useBooking } from '../../../context/BookingContext'
import { CheckCircle2 } from 'lucide-react'
import useAsync from '../../../hooks/useAsync'
import { getAppointment } from '../../../services/appointments'
import { PageLoader } from '../../../components/ui/Spinner'
import StatusBadge from '../../../components/ui/StatusBadge'
import Button from '../../../components/ui/Button'
import { formatDateTime, formatDuration } from '../../../utils/format'
import HairColorSwatch from '../../../components/booking/HairColorSwatch'
import BookingTotal from '../../../components/booking/BookingTotal'

/** Shown right after booking: the saved record and its status (read back from the database). */
export default function BookingConfirmed() {
  const { id } = useParams()
  const { reset } = useBooking()
  // The booking is saved, so empty the wizard for the next booking
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { reset() }, [])
  const { data: a, loading, error } = useAsync(() => getAppointment(id), [id])
  if (loading) return <PageLoader />
  if (error) return <p className="text-center text-red-400">{error}</p>
  return (
    <div className="card mx-auto max-w-xl p-6 text-center sm:p-8">
      <CheckCircle2 className="mx-auto text-orange" size={56} />
      <h2 className="mt-3 font-display text-3xl tracking-wide text-orange">BOOKING SUBMITTED</h2>
      <p className="mt-2 text-sm text-muted">Booking #{a.id}. We'll notify you when the shop confirms it.</p>
      <dl className="mt-6 space-y-2 text-left text-sm">
        <div className="flex justify-between"><dt className="text-muted">Status</dt><dd><StatusBadge status={a.status} /></dd></div>
        <div className="flex justify-between gap-4"><dt className="text-muted">Services</dt><dd className="text-right">{a.service_names}</dd></div>
        {a.hairstyle_name && <div className="flex justify-between"><dt className="text-muted">Hairstyle</dt><dd>{a.hairstyle_name}</dd></div>}
        {a.hair_color_name && <div className="flex justify-between"><dt className="text-muted">Hair color</dt><dd><HairColorSwatch name={a.hair_color_name} hex={a.hair_color_hex} /></dd></div>}
        <div className="flex justify-between"><dt className="text-muted">Stylist</dt><dd>{a.employee_name}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Schedule</dt><dd>{formatDateTime(a.start_at)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Duration</dt><dd>{formatDuration(a.total_minutes)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Total</dt><dd className="font-semibold"><BookingTotal a={a} /> <StatusBadge status={a.payment_status} className="ml-1" /></dd></div>
      </dl>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to={`/customer/bookings/${a.id}`}><Button>View booking</Button></Link>
        <Link to="/customer"><Button variant="outline">Go to dashboard</Button></Link>
      </div>
    </div>
  )
}
