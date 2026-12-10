import { Link } from 'react-router-dom'
import { CalendarCheck, CheckCircle2, Clock, Wallet } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { getMyEmployee } from '../../services/employees'
import { listAppointments } from '../../services/appointments'
import { listCommissions } from '../../services/finance'
import PageHeader from '../../components/ui/PageHeader'
import KpiCard from '../../components/ui/KpiCard'
import StatusBadge from '../../components/ui/StatusBadge'
import EmptyState from '../../components/ui/EmptyState'
import { PageLoader } from '../../components/ui/Spinner'
import AppointmentActions from '../../components/booking/AppointmentActions'
import { DAYS } from '../../constants/statuses'
import { formatClock, formatDateTime, formatPeso, formatTime } from '../../utils/format'

const todayManila = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })

/**
 * Employee dashboard. Every query here only returns this employee's rows,
 * because RLS / the view filter by current_employee_id() in the database.
 */
export default function EmployeeDashboard() {
  const { profile } = useAuth()
  const me = useAsync(() => getMyEmployee(profile.id), [profile.id])
  const today = todayManila()
  const todays = useAsync(() => listAppointments({ from: today, to: today, ascending: true, status: ['pending', 'confirmed', 'in_progress', 'completed'] }), [today])
  const upcoming = useAsync(() => listAppointments({ from: today, status: ['confirmed', 'in_progress'], ascending: true, limit: 50 }), [today])
  const comm = useAsync(() => listCommissions())

  if (me.loading) return <PageLoader />
  if (me.error) return <p className="text-red-400">Your employee record was not found. Please contact the admin.</p>
  const monthKey = today.slice(0, 7)
  const doneThisMonth = (comm.data ?? []).filter((c) => c.start_at && new Date(c.start_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }).startsWith(monthKey))
  const pendingPay = (comm.data ?? []).filter((c) => c.status === 'pending').reduce((s, c) => s + Number(c.commission_amount), 0)
  const todaySched = me.data.schedules.find((s) => s.day_of_week === new Date().getDay())

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={`Hello, ${profile.full_name.split(' ')[0]}`} title="Your dashboard"
        subtitle={todaySched ? `Today's hours: ${formatClock(todaySched.start_time)} – ${formatClock(todaySched.end_time)}` : 'You are off today'} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Today's appointments" value={todays.data?.length ?? '…'} icon={CalendarCheck} />
        <KpiCard label="Upcoming confirmed" value={upcoming.data?.length ?? '…'} icon={Clock} />
        <KpiCard label="Completed this month" value={doneThisMonth.length} icon={CheckCircle2} />
        <KpiCard label="Commission to receive" value={formatPeso(pendingPay)} icon={Wallet} />
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-orange">Today's schedule</h2>
        {todays.loading ? <PageLoader /> : !todays.data?.length ? <EmptyState title="No appointments today" /> : (
          <div className="space-y-3">
            {todays.data.map((a) => (
              <div key={a.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <Link to={`/employee/appointments/${a.id}`} className="min-w-0 hover:text-orange">
                  <p className="font-display text-xl tracking-wide">{formatTime(a.start_at)} – {formatTime(a.end_at)}</p>
                  <p className="truncate font-semibold">{a.customer_name}</p>
                  <p className="truncate text-sm text-muted">{a.service_names}{a.hairstyle_name ? ` · ${a.hairstyle_name}` : ''}{a.hair_color_name ? ` · ${a.hair_color_name}` : ''}</p>
                </Link>
                <div className="flex flex-wrap items-center gap-2"><StatusBadge status={a.status} /><AppointmentActions a={a} role="employee" onChanged={() => { todays.reload(); upcoming.reload(); comm.reload() }} /></div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-orange">Next appointments</h2>
          {!upcoming.data?.length ? <p className="text-sm text-muted">Nothing confirmed yet.</p> : (
            <ul className="divide-y divide-orange/15 text-sm">
              {upcoming.data.slice(0, 6).map((a) => (
                <li key={a.id} className="py-2"><Link to={`/employee/appointments/${a.id}`} className="hover:text-orange">{formatDateTime(a.start_at)} · {a.customer_name}</Link></li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-orange">Services I offer</h2>
          <div className="flex flex-wrap gap-2">
            {me.data.services.map((s) => <span key={s.service_id} className="rounded-full border border-orange/50 px-3 py-1 text-xs">{s.service?.name}</span>)}
          </div>
          <p className="mt-4 text-xs text-muted">
            Weekly hours: {me.data.schedules.length ? me.data.schedules.sort((x, y) => x.day_of_week - y.day_of_week).map((s) => DAYS[s.day_of_week].slice(0, 3)).join(', ') : 'not set'} ·{' '}
            <Link to="/hairstyles" className="text-orange hover:underline">View hairstyle gallery</Link>
          </p>
        </section>
      </div>
    </div>
  )
}
