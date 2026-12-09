import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import useAsync from '../../hooks/useAsync'
import useDebounce from '../../hooks/useDebounce'
import { listPayments, recordPayment, refundPayment } from '../../services/finance'
import PageHeader from '../../components/ui/PageHeader'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import DataTable from '../../components/ui/DataTable'
import StatusBadge from '../../components/ui/StatusBadge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import KpiCard from '../../components/ui/KpiCard'
import { Input, Select } from '../../components/ui/Field'
import { PAYMENT_METHODS, PAYMENT_STATUSES, STATUS_LABELS } from '../../constants/statuses'
import { formatDateTime, formatPeso } from '../../utils/format'
import { Banknote, CircleDollarSign, Undo2 } from 'lucide-react'

const PAYABLE = ['confirmed', 'in_progress', 'completed']

/**
 * Payments. One payment row is created automatically (unpaid) for every booking.
 * Admin records it as paid (cash / GCash / card) and the database stamps the receipt number.
 */
export default function AdminPayments() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [paying, setPaying] = useState(null)
  const [refunding, setRefunding] = useState(null)
  const [busy, setBusy] = useState(false)
  const q = useDebounce(search)
  const { data, loading, error, reload } = useAsync(() => listPayments({ search: q, status, from, to }), [q, status, from, to])

  // Opened from an appointment page with ?appointment=ID -> open the record-payment form directly
  useEffect(() => {
    const apptId = params.get('appointment')
    if (!apptId || !data) return
    const p = data.find((x) => String(x.appointment_id) === apptId)
    if (p?.status === 'unpaid') setPaying(p)
    setParams({}, { replace: true })
  }, [data, params, setParams])

  const refund = async () => {
    setBusy(true)
    try { await refundPayment(refunding.id); toast.success('Payment marked as refunded'); reload() }
    catch (e) { toast.error(e.message) } finally { setBusy(false); setRefunding(null) }
  }

  const rows = data ?? []
  const sum = (st) => rows.filter((p) => p.status === st).reduce((s, p) => s + Number(p.amount), 0)

  const columns = [
    { key: 'appointment', label: 'Appointment', render: (p) => (
      <Link to={`/admin/appointments/${p.appointment_id}`} className="hover:text-orange">
        <span className="block font-semibold">#{p.appointment_id} · {p.appointment.customer?.full_name}</span>
        <span className="text-xs text-muted">{formatDateTime(p.appointment.start_at)} · <StatusBadge status={p.appointment.status} /></span>
      </Link>) },
    { key: 'amount', label: 'Amount', render: (p) => formatPeso(p.amount) },
    { key: 'method', label: 'Method', render: (p) => <span className="uppercase">{p.method || '—'}</span> },
    { key: 'receipt_no', label: 'Receipt', render: (p) => p.receipt_no
        ? <Link to={`/admin/payments/${p.id}/receipt`} className="text-orange hover:underline">{p.receipt_no}</Link> : '—' },
    { key: 'paid_at', label: 'Paid on', render: (p) => (p.paid_at ? formatDateTime(p.paid_at) : '—') },
    { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    { key: 'actions', label: 'Actions', render: (p) => (
      <div className="flex flex-wrap gap-2">
        {p.status === 'unpaid' && (PAYABLE.includes(p.appointment.status)
          ? <Button size="sm" onClick={() => setPaying(p)}>Record payment</Button>
          : <span className="text-xs text-muted">{p.appointment.status === 'pending' ? 'Approve booking first' : 'Not payable'}</span>)}
        {p.status === 'paid' && <Button size="sm" variant="outline" onClick={() => setRefunding(p)}>Refund</Button>}
      </div>) },
  ]

  return (
    <div>
      <PageHeader eyebrow="Manage" title="Payments" />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard label="Paid (filtered)" value={formatPeso(sum('paid'))} icon={CircleDollarSign} />
        <KpiCard label="Unpaid (filtered)" value={formatPeso(sum('unpaid'))} icon={Banknote} />
        <KpiCard label="Refunded (filtered)" value={formatPeso(sum('refunded'))} icon={Undo2} />
      </div>
      <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search receipt or reference no…">
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All"
          options={PAYMENT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </SearchFilterBar>
      {error ? <p className="text-red-400">{error}</p> : <DataTable columns={columns} rows={data} loading={loading} empty="No payments match the filters" />}

      {paying && <RecordPayment payment={paying} onClose={() => setPaying(null)} onSaved={() => { setPaying(null); reload() }} />}
      <ConfirmDialog open={!!refunding} danger loading={busy} title="Refund payment" confirmLabel="Refund"
        message={`Mark ${formatPeso(refunding?.amount)} (${refunding?.receipt_no}) as refunded? It will no longer count as revenue. This cannot be undone.`}
        onCancel={() => setRefunding(null)} onConfirm={refund} />
    </div>
  )
}

function RecordPayment({ payment, onClose, onSaved }) {
  const [method, setMethod] = useState('cash')
  const [amount, setAmount] = useState(payment.amount)
  const [ref, setRef] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    if (!(Number(amount) > 0)) return toast.error('Amount must be more than zero')
    if (method !== 'cash' && !ref.trim()) return toast.error('Enter the GCash / card reference number')
    setSaving(true)
    try { await recordPayment(payment.id, { method, amount: Number(amount), reference_no: ref.trim() }); toast.success('Payment recorded'); onSaved() }
    catch (err) { toast.error(err.message) } finally { setSaving(false) }
  }

  return (
    <Modal open onClose={onClose} title="Record payment">
      <form onSubmit={save} className="space-y-4">
        <p className="text-sm text-muted">Appointment #{payment.appointment_id} · {payment.appointment.customer?.full_name} · booked total {formatPeso(payment.amount)}</p>
        <Select label="Method" value={method} onChange={(e) => setMethod(e.target.value)}
          options={PAYMENT_METHODS.map((m) => ({ value: m, label: m === 'gcash' ? 'GCash' : m[0].toUpperCase() + m.slice(1) }))} />
        <Input label="Amount received (₱)" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        {method !== 'cash' && <Input label="Reference number" value={ref} onChange={(e) => setRef(e.target.value)} />}
        <div className="flex justify-end gap-3">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" loading={saving}>Mark as paid</Button>
        </div>
      </form>
    </Modal>
  )
}
