import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, CheckCircle2, Clock, XCircle } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import { listAppointments } from '../../services/appointments'
import { getMyActivePromo } from '../../services/promos'
import PromoBanner from '../../components/booking/PromoBanner'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/ui/PageHeader'
import KpiCard from '../../components/ui/KpiCard'
import Tabs from '../../components/ui/Tabs'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { PageLoader } from '../../components/ui/Spinner'
import BookingCard from '../../components/booking/BookingCard'
import CancelBookingDialog from '../../components/booking/CancelBookingDialog'

const TABS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

/** Figma "YOUR DASHBOARD" + summary counts and status tabs. Data = the customer's own rows (RLS). */
export default function CustomerDashboard() {
  const { user, profile } = useAuth()
  const [tab, setTab] = useState('upcoming')
  const [toCancel, setToCancel] = useState(null)
  const { data, loading, error, reload } = useAsync(() => listAppointments({ customerId: user.id }), [user.id])
  const { data: promo } = useAsync(getMyActivePromo)

  const now = new Date()
  const groups = useMemo(() => {
    const rows = data ?? []
    return {
      upcoming: rows.filter((a) => ['pending', 'confirmed', 'in_progress'].includes(a.status) && new Date(a.end_at) >= now).reverse(),
      pending: rows.filter((a) => a.status === 'pending'),
      confirmed: rows.filter((a) => a.status === 'confirmed'),
      completed: rows.filter((a) => a.status === 'completed'),
      cancelled: rows.filter((a) => ['cancelled', 'rejected'].includes(a.status)),
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const soon = groups.upcoming.find((a) => a.status === 'confirmed' && new Date(a.start_at) - now < 24 * 3600 * 1000)

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader center title="Your dashboard" subtitle={`Hi ${profile?.full_name?.split(' ')[0] ?? ''}, here are your bookings.`} />
      <PromoBanner promo={promo} />
      {soon && (
        <div className="mb-6 rounded-xl border border-orange bg-orange/10 p-4 text-sm">
          <strong className="text-orange">Reminder:</strong> your {soon.service_names} with {soon.employee_name} is coming up within 24 hours.
        </div>
      )}
      {loading ? <PageLoader /> : error ? <p className="text-red-400">{error}</p> : (
        <>
          <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            <KpiCard label="Upcoming" value={groups.upcoming.length} icon={CalendarCheck} />
            <KpiCard label="Pending" value={groups.pending.length} icon={Clock} />
            <KpiCard label="Completed" value={groups.completed.length} icon={CheckCircle2} />
            <KpiCard label="Cancelled" value={groups.cancelled.length} icon={XCircle} />
          </div>
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-2xl font-bold uppercase text-cream/90">Bookings</h2>
            <div className="flex gap-2">
              <Link to="/customer/history"><Button variant="outline" size="sm">Full history</Button></Link>
              <Link to="/book"><Button size="sm">Book now</Button></Link>
            </div>
          </div>
          <div className="mb-4 overflow-x-auto pb-1">
            <Tabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, count: groups[t.value].length }))} />
          </div>
          <div className="space-y-4">
            {groups[tab].length ? groups[tab].map((a) => (
              <BookingCard key={a.id} a={a} onCancel={setToCancel} detailsTo={`/customer/bookings/${a.id}`} />
            )) : <EmptyState title="No bookings here" action={<Link to="/book"><Button size="sm">Book an appointment</Button></Link>} />}
          </div>
        </>
      )}
      <CancelBookingDialog booking={toCancel} onClose={() => setToCancel(null)} onDone={reload} />
    </div>
  )
}
