import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Clock, Coins, Scissors, Users, Wallet } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import { getDailyRevenue, getDashboardSummary, getServiceBookings } from '../../services/reports'
import { listAppointments } from '../../services/appointments'
import PageHeader from '../../components/ui/PageHeader'
import KpiCard from '../../components/ui/KpiCard'
import DateRangeFilter, { PRESETS } from '../../components/ui/DateRangeFilter'
import { PageLoader } from '../../components/ui/Spinner'
import StatusBadge from '../../components/ui/StatusBadge'
import Button from '../../components/ui/Button'
import { AppointmentsLine, ChartCard, PopularServicesBar, RevenueBar, StatusDoughnut } from '../../components/charts/Charts'
import { appointmentsOverTime, popularServices, revenueOverTime, statusBreakdown } from '../../utils/aggregate'
import { formatDateTime, formatPeso } from '../../utils/format'

/** Admin dashboard: KPI cards from the v_admin_dashboard_summary VIEW + 4 charts from real records. */
export default function AdminDashboard() {
  const [range, setRange] = useState({ preset: '30d', ...PRESETS['30d']() })
  const summary = useAsync(getDashboardSummary)
  const charts = useAsync(async () => {
    const [appointments, revenue, services, recent] = await Promise.all([
      listAppointments({ from: range.from, to: range.to }),
      getDailyRevenue(range.from, range.to),
      getServiceBookings(range.from, range.to),
      listAppointments({ orderBy: 'created_at', limit: 6 }),
    ])
    return { appointments, revenue, services, recent }
  }, [range.from, range.to])

  const s = summary.data
  return (
    <div>
      <PageHeader eyebrow="Overview" title="Admin dashboard" actions={<DateRangeFilter value={range} onChange={setRange} />} />
      {summary.loading ? <PageLoader /> : summary.error ? <p className="text-red-400">{summary.error}</p> : (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <KpiCard label="Total customers" value={s.total_customers} icon={Users} />
          <KpiCard label="Today's appointments" value={s.todays_appointments} icon={CalendarDays} />
          <KpiCard label="Total revenue" value={formatPeso(s.total_revenue)} icon={Wallet} hint="Completed and paid services" />
          <KpiCard label="Pending appointments" value={s.pending_appointments} icon={Clock} hint="Waiting for approval" />
          <KpiCard label="Barbers / stylists" value={s.active_employees} icon={Scissors} hint="Active" />
          <KpiCard label="Employee commissions" value={formatPeso(s.total_commissions)} icon={Coins} hint="From completed services" />
        </div>
      )}
      {charts.loading ? <PageLoader /> : charts.error ? <p className="text-red-400">{charts.error}</p> : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard title="Appointment overview"><AppointmentsLine data={appointmentsOverTime(charts.data.appointments, range.from, range.to)} /></ChartCard>
            <ChartCard title="Revenue overview"><RevenueBar data={revenueOverTime(charts.data.revenue, range.from, range.to)} /></ChartCard>
            <ChartCard title="Appointment status"><StatusDoughnut data={statusBreakdown(charts.data.appointments)} /></ChartCard>
            <ChartCard title="Popular services"><PopularServicesBar data={popularServices(charts.data.services)} /></ChartCard>
          </div>
          <section className="card mt-6 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-orange">Recent bookings</h2>
              <Link to="/admin/appointments"><Button size="sm" variant="outline">View all</Button></Link>
            </div>
            <ul className="divide-y divide-orange/15">
              {charts.data.recent.map((a) => (
                <li key={a.id} className="flex flex-col gap-1 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <Link to={`/admin/appointments/${a.id}`} className="font-semibold hover:text-orange">{a.customer_name} · {a.service_names}</Link>
                  <span className="flex items-center gap-3 text-muted">{formatDateTime(a.start_at)} <StatusBadge status={a.status} /></span>
                </li>
              ))}
              {!charts.data.recent.length && <li className="py-4 text-center text-sm text-muted">No bookings yet</li>}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
