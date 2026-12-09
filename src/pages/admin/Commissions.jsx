import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import useAsync from '../../hooks/useAsync'
import { listCommissions, markCommissionsPaid } from '../../services/finance'
import { listEmployees } from '../../services/employees'
import PageHeader from '../../components/ui/PageHeader'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import DataTable from '../../components/ui/DataTable'
import StatusBadge from '../../components/ui/StatusBadge'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import KpiCard from '../../components/ui/KpiCard'
import { Input, Select } from '../../components/ui/Field'
import { formatDate, formatPeso } from '../../utils/format'
import { HandCoins, Store, Wallet } from 'lucide-react'

/**
 * Commissions are created by the database when an appointment becomes Completed.
 * Amount = service total x the rate at that time (computed in the v_commission_details view).
 * Admin pays them out (pending -> paid).
 */
export default function AdminCommissions() {
  const [employeeId, setEmployeeId] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [selected, setSelected] = useState([])
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const emps = useAsync(() => listEmployees())
  const { data, loading, error, reload } = useAsync(() => listCommissions({ employeeId, status, from, to }), [employeeId, status, from, to])
  const rows = data ?? []
  const pendingRows = rows.filter((c) => c.status === 'pending')
  const total = (list, key) => list.reduce((s, c) => s + Number(c[key]), 0)
  const selectedRows = rows.filter((c) => selected.includes(c.id))

  const flip = (id) => setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  const allPendingSelected = pendingRows.length > 0 && pendingRows.every((c) => selected.includes(c.id))

  const payOut = async () => {
    setBusy(true)
    try { await markCommissionsPaid(selected); toast.success(`${selected.length} commission(s) marked as paid`); setSelected([]); reload() }
    catch (e) { toast.error(e.message) } finally { setBusy(false); setConfirming(false) }
  }

  const columns = [
    { key: 'pick', label: 'Select', render: (c) => c.status === 'pending'
        ? <input type="checkbox" aria-label={`Select commission ${c.id}`} className="accent-orange" checked={selected.includes(c.id)} onChange={() => flip(c.id)} />
        : <span className="text-xs text-muted">—</span> },
    { key: 'employee_name', label: 'Employee' },
    { key: 'appointment_id', label: 'Appointment', render: (c) => <Link to={`/admin/appointments/${c.appointment_id}`} className="text-orange hover:underline">#{c.appointment_id} · {formatDate(c.start_at)}</Link> },
    { key: 'service_total', label: 'Service total', render: (c) => formatPeso(c.service_total) },
    { key: 'rate_applied', label: 'Rate', render: (c) => `${Number(c.rate_applied)}%` },
    { key: 'commission_amount', label: 'Commission', render: (c) => <strong>{formatPeso(c.commission_amount)}</strong> },
    { key: 'shop_share', label: 'Shop share', render: (c) => formatPeso(c.shop_share) },
    { key: 'status', label: 'Status', render: (c) => <span className="whitespace-nowrap"><StatusBadge status={c.status} />{c.paid_at && <span className="ml-1 text-xs text-muted">{formatDate(c.paid_at)}</span>}</span> },
  ]

  return (
    <div>
      <PageHeader eyebrow="Manage" title="Commissions" actions={
        <Button size="sm" disabled={!selected.length} onClick={() => setConfirming(true)}>Mark {selected.length || ''} as paid</Button>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard label="Commission (filtered)" value={formatPeso(total(rows, 'commission_amount'))} icon={HandCoins} />
        <KpiCard label="Still to pay out" value={formatPeso(total(pendingRows, 'commission_amount'))} icon={Wallet} />
        <KpiCard label="Shop share" value={formatPeso(total(rows, 'shop_share'))} icon={Store} />
      </div>
      <SearchFilterBar>
        <Select label="Employee" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="All employees"
          options={(emps.data ?? []).map((e) => ({ value: e.id, label: e.profile.full_name }))} />
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All"
          options={[{ value: 'pending', label: 'Pending' }, { value: 'paid', label: 'Paid' }]} />
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </SearchFilterBar>
      {pendingRows.length > 0 && (
        <label className="mb-3 flex items-center gap-2 text-sm">
          <input type="checkbox" className="accent-orange" checked={allPendingSelected}
            onChange={() => setSelected(allPendingSelected ? [] : pendingRows.map((c) => c.id))} />
          Select all pending ({pendingRows.length})
        </label>
      )}
      {error ? <p className="text-red-400">{error}</p> : <DataTable columns={columns} rows={data} loading={loading} empty="No commissions yet. They appear when appointments are completed." />}
      <ConfirmDialog open={confirming} loading={busy} title="Pay out commissions" confirmLabel="Mark as paid"
        message={`Mark ${selected.length} commission(s) totalling ${formatPeso(total(selectedRows, 'commission_amount'))} as paid?`}
        onCancel={() => setConfirming(false)} onConfirm={payOut} />
    </div>
  )
}
