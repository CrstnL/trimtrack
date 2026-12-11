import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Trash2 } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import useDebounce from '../../hooks/useDebounce'
import { deleteAppointment, listAppointments } from '../../services/appointments'
import { listPublicStylists } from '../../services/employees'
import PageHeader from '../../components/ui/PageHeader'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import { Input, Select } from '../../components/ui/Field'
import DataTable from '../../components/ui/DataTable'
import StatusBadge from '../../components/ui/StatusBadge'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import AppointmentActions from '../../components/booking/AppointmentActions'
import { APPOINTMENT_STATUSES, STATUS_LABELS } from '../../constants/statuses'
import { formatDateTime, formatPeso } from '../../utils/format'

/** Admin appointment management: search by customer/stylist/service + filter by status, stylist and dates. */
export default function AdminAppointments({ role = 'admin' }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [toDelete, setToDelete] = useState(null)
  const q = useDebounce(search)
  const stylists = useAsync(listPublicStylists)
  const { data, loading, error, reload } = useAsync(() => listAppointments({ search: q, status, employeeId, from, to }), [q, status, employeeId, from, to])

  const remove = async () => {
    try { await deleteAppointment(toDelete.id); toast.success('Appointment deleted'); reload() } catch (e) { toast.error(e.message) } finally { setToDelete(null) }
  }

  const columns = [
    { key: 'id', label: '#', render: (a) => <Link className="text-orange hover:underline" to={`/admin/appointments/${a.id}`}>#{a.id}</Link> },
    { key: 'customer_name', label: 'Customer' },
    { key: 'service_names', label: 'Services', render: (a) => <span className="line-clamp-2">{a.service_names}</span> },
    { key: 'employee_name', label: 'Stylist' },
    { key: 'start_at', label: 'Schedule', render: (a) => formatDateTime(a.start_at) },
    { key: 'total_amount', label: 'Total', render: (a) => <span className="whitespace-nowrap">{formatPeso(Number(a.total_amount) - Number(a.discount_amount ?? 0))} <StatusBadge status={a.payment_status} /></span> },
    { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    { key: 'actions', label: 'Actions', render: (a) => (
      <div className="flex flex-wrap items-center justify-end gap-2 xl:justify-start">
        <AppointmentActions a={a} role={role} onChanged={reload} />
        {['cancelled', 'rejected'].includes(a.status) && (
          <button onClick={() => setToDelete(a)} aria-label="Delete" className="text-muted hover:text-red-400"><Trash2 size={16} /></button>
        )}
      </div>
    ) },
  ]

  return (
    <div>
      <PageHeader eyebrow="Manage" title="Appointments" subtitle={data ? `${data.length} appointment(s)` : ''} />
      <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search customer, stylist or service…">
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses"
          options={APPOINTMENT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
        <Select label="Stylist" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="All stylists"
          options={(stylists.data ?? []).map((s) => ({ value: s.id, label: s.full_name }))} />
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </SearchFilterBar>
      {error ? <p className="text-red-400">{error}</p> : <DataTable columns={columns} rows={data} loading={loading} empty="No appointments match the filters" />}
      <ConfirmDialog open={!!toDelete} danger title="Delete appointment" confirmLabel="Delete"
        message={`Permanently delete appointment #${toDelete?.id}? Only cancelled or rejected bookings without payments can be deleted.`}
        onCancel={() => setToDelete(null)} onConfirm={remove} />
    </div>
  )
}
