import { useMemo, useState } from 'react'
import { format, parseISO, startOfWeek } from 'date-fns'
import { Download } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import { getDailyRevenue, getServiceBookings } from '../../services/reports'
import { listAppointments } from '../../services/appointments'
import { listCommissions } from '../../services/finance'
import PageHeader from '../../components/ui/PageHeader'
import Tabs from '../../components/ui/Tabs'
import Button from '../../components/ui/Button'
import DataTable from '../../components/ui/DataTable'
import KpiCard from '../../components/ui/KpiCard'
import DateRangeFilter, { PRESETS } from '../../components/ui/DateRangeFilter'
import { Select } from '../../components/ui/Field'
import { PageLoader } from '../../components/ui/Spinner'
import { ChartCard, PopularServicesBar, RevenueBar, StatusDoughnut } from '../../components/charts/Charts'
import { popularServices, statusBreakdown } from '../../utils/aggregate'
import { exportToCsv } from '../../utils/csv'
import { formatDateTime, formatPeso } from '../../utils/format'
import { STATUS_LABELS } from '../../constants/statuses'

const TABS = [
  { value: 'sales', label: 'Sales' },
  { value: 'services', label: 'Services' },
  { value: 'employees', label: 'Employees' },
  { value: 'commissions', label: 'Commissions' },
  { value: 'appointments', label: 'Appointments' },
]

/** Group daily revenue rows into day / week / month periods. */
function groupSales(rows, by) {
  const groups = {}
  rows.forEach((r) => {
    const d = parseISO(r.day)
    const key = by === 'month' ? format(d, 'yyyy-MM') : by === 'week' ? format(startOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd') : r.day
    const label = by === 'month' ? format(d, 'MMM yyyy') : by === 'week' ? `Week of ${format(startOfWeek(d, { weekStartsOn: 1 }), 'MMM d')}` : format(d, 'MMM d, yyyy')
    groups[key] ??= { key, label, revenue: 0, paid_appointments: 0 }
    groups[key].revenue += Number(r.revenue)
    groups[key].paid_appointments += Number(r.paid_appointments)
  })
  return Object.values(groups).sort((a, b) => a.key.localeCompare(b.key))
}

/** Reports & analytics: every number comes from the database for the chosen date range. */
export default function AdminReports() {
  const [tab, setTab] = useState('sales')
  const [range, setRange] = useState({ preset: '30d', ...PRESETS['30d']() })
  const [by, setBy] = useState('day')
  const { from, to } = range
  const { data, loading, error } = useAsync(async () => {
    const [revenue, services, appts, comms] = await Promise.all([
      getDailyRevenue(from, to), getServiceBookings(from, to), listAppointments({ from, to }), listCommissions({ from, to }),
    ])
    return { revenue, services, appts, comms }
  }, [from, to])

  const report = useMemo(() => {
    if (!data) return null
    const sales = groupSales(data.revenue, by)
    const svc = {}
    data.services.filter((s) => !['cancelled', 'rejected'].includes(s.status)).forEach((s) => {
      svc[s.service_id] ??= { id: s.service_id, service: s.service_name, category: s.category_name, bookings: 0, booked_value: 0 }
      svc[s.service_id].bookings += 1
      svc[s.service_id].booked_value += Number(s.price_at_booking)
    })
    const emp = {}
    data.appts.forEach((a) => {
      emp[a.employee_id] ??= { id: a.employee_id, employee: a.employee_name, appointments: 0, completed: 0, cancelled: 0, paid_sales: 0 }
      const e = emp[a.employee_id]
      e.appointments += 1
      if (a.status === 'completed') e.completed += 1
      if (['cancelled', 'rejected'].includes(a.status)) e.cancelled += 1
      if (a.payment_status === 'paid') e.paid_sales += Number(a.total_amount)
    })
    const com = {}
    data.comms.forEach((c) => {
      com[c.employee_id] ??= { id: c.employee_id, employee: c.employee_name, count: 0, commission: 0, paid_out: 0, pending: 0 }
      const r = com[c.employee_id]
      r.count += 1
      r.commission += Number(c.commission_amount)
      r[c.status === 'paid' ? 'paid_out' : 'pending'] += Number(c.commission_amount)
    })
    return {
      sales, services: Object.values(svc).sort((a, b) => b.bookings - a.bookings),
      employees: Object.values(emp).sort((a, b) => b.completed - a.completed),
      commissions: Object.values(com),
      totalRevenue: sales.reduce((s, r) => s + r.revenue, 0),
      paidCount: sales.reduce((s, r) => s + r.paid_appointments, 0),
    }
  }, [data, by])

  const exportTab = () => {
    const name = `trimtrack-${tab}-${from}-to-${to}.csv`
    if (tab === 'sales') exportToCsv(name, report.sales.map((r) => ({ period: r.label, paid_appointments: r.paid_appointments, revenue: r.revenue })))
    if (tab === 'services') exportToCsv(name, report.services.map(({ id: _id, ...r }) => r))
    if (tab === 'employees') exportToCsv(name, report.employees.map(({ id: _id, ...r }) => r))
    if (tab === 'commissions') exportToCsv(name, report.commissions.map(({ id: _id, ...r }) => r))
    if (tab === 'appointments') exportToCsv(name, data.appts.map((a) => ({
      id: a.id, schedule: formatDateTime(a.start_at), customer: a.customer_name, stylist: a.employee_name, services: a.service_names,
      total: a.total_amount, status: STATUS_LABELS[a.status], payment: STATUS_LABELS[a.payment_status],
    })))
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Analytics" title="Reports" actions={
        <Button size="sm" variant="outline" onClick={exportTab} disabled={!report}><Download size={14} /> Export CSV</Button>} />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
        <DateRangeFilter value={range} onChange={setRange} />
      </div>
      {error && <p className="text-red-400">{error}</p>}
      {loading || !report ? <PageLoader /> : (
        <>
          {tab === 'sales' && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <KpiCard label="Revenue (completed + paid)" value={formatPeso(report.totalRevenue)} />
                <KpiCard label="Paid appointments" value={report.paidCount} />
                <KpiCard label="Average per appointment" value={formatPeso(report.paidCount ? report.totalRevenue / report.paidCount : 0)} />
              </div>
              <div className="flex items-end gap-3">
                <Select label="Group by" value={by} onChange={(e) => setBy(e.target.value)}
                  options={[{ value: 'day', label: 'Daily' }, { value: 'week', label: 'Weekly' }, { value: 'month', label: 'Monthly' }]} />
              </div>
              <ChartCard title="Revenue"><RevenueBar data={report.sales} /></ChartCard>
              <DataTable rowKey="key" rows={report.sales} empty="No paid sales in this period" columns={[
                { key: 'label', label: 'Period' }, { key: 'paid_appointments', label: 'Paid appointments' },
                { key: 'revenue', label: 'Revenue', render: (r) => formatPeso(r.revenue) },
              ]} />
            </>
          )}
          {tab === 'services' && (
            <>
              <ChartCard title="Most booked services"><PopularServicesBar data={popularServices(data.services)} /></ChartCard>
              <DataTable rows={report.services} empty="No bookings in this period" columns={[
                { key: 'service', label: 'Service' }, { key: 'category', label: 'Category' }, { key: 'bookings', label: 'Bookings' },
                { key: 'booked_value', label: 'Booked value', render: (r) => formatPeso(r.booked_value) },
              ]} />
            </>
          )}
          {tab === 'employees' && (
            <DataTable rows={report.employees} empty="No appointments in this period" columns={[
              { key: 'employee', label: 'Employee' }, { key: 'appointments', label: 'Appointments' }, { key: 'completed', label: 'Completed' },
              { key: 'cancelled', label: 'Cancelled / rejected' }, { key: 'paid_sales', label: 'Paid sales', render: (r) => formatPeso(r.paid_sales) },
            ]} />
          )}
          {tab === 'commissions' && (
            <DataTable rows={report.commissions} empty="No commissions in this period" columns={[
              { key: 'employee', label: 'Employee' }, { key: 'count', label: 'Completed jobs' },
              { key: 'commission', label: 'Commission', render: (r) => formatPeso(r.commission) },
              { key: 'paid_out', label: 'Paid out', render: (r) => formatPeso(r.paid_out) },
              { key: 'pending', label: 'Pending', render: (r) => formatPeso(r.pending) },
            ]} />
          )}
          {tab === 'appointments' && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <KpiCard label="Appointments" value={data.appts.length} />
                <KpiCard label="Completed" value={data.appts.filter((a) => a.status === 'completed').length} />
                <KpiCard label="Cancelled / rejected" value={data.appts.filter((a) => ['cancelled', 'rejected'].includes(a.status)).length} />
              </div>
              <ChartCard title="Status breakdown"><StatusDoughnut data={statusBreakdown(data.appts)} /></ChartCard>
            </>
          )}
        </>
      )}
    </div>
  )
}
