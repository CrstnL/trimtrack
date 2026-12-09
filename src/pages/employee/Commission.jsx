import { useState } from 'react'
import { Link } from 'react-router-dom'
import { HandCoins, Percent, Wallet } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { getMyEmployee } from '../../services/employees'
import { listCommissions } from '../../services/finance'
import PageHeader from '../../components/ui/PageHeader'
import KpiCard from '../../components/ui/KpiCard'
import DataTable from '../../components/ui/DataTable'
import StatusBadge from '../../components/ui/StatusBadge'
import { Input, Select } from '../../components/ui/Field'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import { formatDate, formatPeso } from '../../utils/format'

/** The employee's own commissions (RLS returns only their rows). */
export default function EmployeeCommission() {
  const { profile } = useAuth()
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const me = useAsync(() => getMyEmployee(profile.id), [profile.id])
  const { data, loading, error } = useAsync(() => listCommissions({ status, from, to }), [status, from, to])
  const rows = data ?? []
  const sum = (list) => list.reduce((s, c) => s + Number(c.commission_amount), 0)

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Earnings" title="My commission" />
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Current rate" value={me.data ? `${Number(me.data.commission_rate)}%` : '…'} icon={Percent} />
        <KpiCard label="Earned (filtered)" value={formatPeso(sum(rows))} icon={HandCoins} />
        <KpiCard label="Not yet paid out" value={formatPeso(sum(rows.filter((c) => c.status === 'pending')))} icon={Wallet} />
      </div>
      <SearchFilterBar>
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All"
          options={[{ value: 'pending', label: 'Pending' }, { value: 'paid', label: 'Paid' }]} />
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </SearchFilterBar>
      {error ? <p className="text-red-400">{error}</p> : (
        <DataTable rows={data} loading={loading} empty="No commissions yet. You earn one each time you complete an appointment." columns={[
          { key: 'appointment_id', label: 'Appointment', render: (c) => <Link to={`/employee/appointments/${c.appointment_id}`} className="text-orange hover:underline">#{c.appointment_id}</Link> },
          { key: 'start_at', label: 'Date', render: (c) => formatDate(c.start_at) },
          { key: 'service_total', label: 'Service total', render: (c) => formatPeso(c.service_total) },
          { key: 'rate_applied', label: 'Rate', render: (c) => `${Number(c.rate_applied)}%` },
          { key: 'commission_amount', label: 'My commission', render: (c) => <strong>{formatPeso(c.commission_amount)}</strong> },
          { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
          { key: 'paid_at', label: 'Paid on', render: (c) => (c.paid_at ? formatDate(c.paid_at) : '—') },
        ]} />
      )}
    </div>
  )
}
