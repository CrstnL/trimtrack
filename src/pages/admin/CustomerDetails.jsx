import { Link, useParams } from 'react-router-dom'
import useAsync from '../../hooks/useAsync'
import { getProfile } from '../../services/people'
import { listAppointments } from '../../services/appointments'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import DataTable from '../../components/ui/DataTable'
import StatusBadge from '../../components/ui/StatusBadge'
import KpiCard from '../../components/ui/KpiCard'
import { PageLoader } from '../../components/ui/Spinner'
import { formatDate, formatDateTime, formatPeso } from '../../utils/format'
import { CalendarCheck, CheckCircle2, Wallet } from 'lucide-react'
import VerifiedBadge from '../../components/auth/VerifiedBadge'

/** One customer: contact info + full booking history. */
export default function CustomerDetails() {
  const { id } = useParams()
  const profile = useAsync(() => getProfile(id), [id])
  const appts = useAsync(() => listAppointments({ customerId: id }), [id])

  if (profile.loading) return <PageLoader />
  if (profile.error) return <p className="text-red-400">{profile.error}</p>
  const c = profile.data
  const list = appts.data ?? []
  const spent = list.filter((a) => a.payment_status === 'paid').reduce((s, a) => s + Number(a.total_amount) - Number(a.discount_amount ?? 0), 0)

  const columns = [
    { key: 'id', label: '#', render: (a) => <Link className="text-orange hover:underline" to={`/admin/appointments/${a.id}`}>#{a.id}</Link> },
    { key: 'service_names', label: 'Services' },
    { key: 'employee_name', label: 'Stylist' },
    { key: 'start_at', label: 'Schedule', render: (a) => formatDateTime(a.start_at) },
    { key: 'total_amount', label: 'Total', render: (a) => <span className="whitespace-nowrap">{formatPeso(Number(a.total_amount) - Number(a.discount_amount ?? 0))} <StatusBadge status={a.payment_status} /></span> },
    { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} /> },
  ]

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Customer" title={c.full_name}
        subtitle={`${c.email} · ${c.contact_number || 'no contact'} · joined ${formatDate(c.created_at)} · ${c.is_active ? 'Active' : 'Inactive'}`}
        actions={<div className="flex items-center gap-3"><VerifiedBadge verified={!!c.email_verified_at} /><Link to="/admin/customers"><Button size="sm" variant="outline">Back to list</Button></Link></div>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Bookings" value={list.length} icon={CalendarCheck} />
        <KpiCard label="Completed" value={list.filter((a) => a.status === 'completed').length} icon={CheckCircle2} />
        <KpiCard label="Total paid" value={formatPeso(spent)} icon={Wallet} />
      </div>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-orange">Booking history</h2>
      {appts.error ? <p className="text-red-400">{appts.error}</p> : <DataTable columns={columns} rows={appts.data} loading={appts.loading} empty="No bookings yet" />}
    </div>
  )
}
