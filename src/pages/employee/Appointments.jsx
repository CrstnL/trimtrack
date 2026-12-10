import { useState } from 'react'
import { Link } from 'react-router-dom'
import useAsync from '../../hooks/useAsync'
import useDebounce from '../../hooks/useDebounce'
import { listAppointments } from '../../services/appointments'
import PageHeader from '../../components/ui/PageHeader'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import DataTable from '../../components/ui/DataTable'
import StatusBadge from '../../components/ui/StatusBadge'
import AppointmentActions from '../../components/booking/AppointmentActions'
import { Input, Select } from '../../components/ui/Field'
import { APPOINTMENT_STATUSES, STATUS_LABELS } from '../../constants/statuses'
import { formatDateTime } from '../../utils/format'
import HairColorSwatch from '../../components/booking/HairColorSwatch'

/** The employee's assigned appointments only (the database view filters the rows). Prices are not shown to staff. */
export default function EmployeeAppointments() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const q = useDebounce(search)
  const { data, loading, error, reload } = useAsync(() => listAppointments({ search: q, status, from, to }), [q, status, from, to])

  const columns = [
    { key: 'id', label: '#', render: (a) => <Link className="text-orange hover:underline" to={`/employee/appointments/${a.id}`}>#{a.id}</Link> },
    { key: 'customer_name', label: 'Customer' },
    { key: 'service_names', label: 'Services', render: (a) => <span className="line-clamp-2">{a.service_names}</span> },
    { key: 'hairstyle_name', label: 'Hairstyle', render: (a) => a.hairstyle_name || '—' },
    { key: 'hair_color_name', label: 'Hair color', render: (a) => a.hair_color_name ? <HairColorSwatch name={a.hair_color_name} hex={a.hair_color_hex} /> : '—' },
    { key: 'start_at', label: 'Schedule', render: (a) => formatDateTime(a.start_at) },
    { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    { key: 'actions', label: 'Actions', render: (a) => <AppointmentActions a={a} role="employee" onChanged={reload} /> },
  ]

  return (
    <div>
      <PageHeader eyebrow="Assigned to me" title="My appointments" subtitle={data ? `${data.length} appointment(s)` : ''} />
      <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search customer or service…">
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses"
          options={APPOINTMENT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </SearchFilterBar>
      {error ? <p className="text-red-400">{error}</p> : <DataTable columns={columns} rows={data} loading={loading} empty="No appointments assigned to you" />}
    </div>
  )
}
