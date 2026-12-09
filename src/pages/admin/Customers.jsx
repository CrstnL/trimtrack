import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import useAsync from '../../hooks/useAsync'
import useDebounce from '../../hooks/useDebounce'
import { listCustomers } from '../../services/people'
import { setUserActive } from '../../services/employees'
import PageHeader from '../../components/ui/PageHeader'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import DataTable from '../../components/ui/DataTable'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Select } from '../../components/ui/Field'
import VerifiedBadge from '../../components/auth/VerifiedBadge'
import { formatDate } from '../../utils/format'

/**
 * Customer management. Customers register themselves, so there is no "add" here.
 * Customers are never hard-deleted (their bookings and payments must stay on record),
 * the admin deactivates them instead, which also blocks their login.
 */
export default function AdminCustomers() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [toToggle, setToToggle] = useState(null)
  const [busy, setBusy] = useState(false)
  const q = useDebounce(search)
  const { data, loading, error, reload } = useAsync(() => listCustomers({ search: q, status }), [q, status])

  const toggle = async () => {
    setBusy(true)
    try {
      await setUserActive(toToggle.id, !toToggle.is_active)
      toast.success(toToggle.is_active ? 'Customer deactivated' : 'Customer activated')
      reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false); setToToggle(null) }
  }

  const columns = [
    { key: 'full_name', label: 'Customer', render: (c) => (
      <Link to={`/admin/customers/${c.id}`} className="hover:text-orange">
        <span className="block font-semibold">{c.full_name}</span><span className="text-xs text-muted">{c.email}</span>
      </Link>) },
    { key: 'contact_number', label: 'Contact', render: (c) => c.contact_number || '—' },
    { key: 'sex', label: 'Sex', render: (c) => <span className="capitalize">{c.sex?.replaceAll('_', ' ') || '—'}</span> },
    { key: 'email_verified_at', label: 'Email', render: (c) => <VerifiedBadge verified={!!c.email_verified_at} /> },
    { key: 'created_at', label: 'Joined', render: (c) => formatDate(c.created_at) },
    { key: 'is_active', label: 'Status', render: (c) => (
      <button onClick={() => setToToggle(c)} className={`rounded border px-2 py-0.5 text-xs ${c.is_active ? 'border-green-500/60 text-green-400' : 'border-zinc-500 text-zinc-400'}`}>
        {c.is_active ? 'Active' : 'Inactive'}
      </button>) },
    { key: 'actions', label: 'Actions', render: (c) => <Link to={`/admin/customers/${c.id}`} className="text-xs font-semibold uppercase text-orange hover:underline">View</Link> },
  ]

  return (
    <div>
      <PageHeader eyebrow="Manage" title="Customers" subtitle={data ? `${data.length} customer(s)` : ''} />
      <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search name or email…">
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All"
          options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
      </SearchFilterBar>
      {error ? <p className="text-red-400">{error}</p> : <DataTable columns={columns} rows={data} loading={loading} empty="No customers found" />}
      <ConfirmDialog open={!!toToggle} loading={busy} title={toToggle?.is_active ? 'Deactivate customer' : 'Activate customer'}
        message={toToggle?.is_active
          ? `${toToggle?.full_name} will not be able to log in or book. Their booking history is kept.`
          : `${toToggle?.full_name} will be able to log in and book again.`}
        onCancel={() => setToToggle(null)} onConfirm={toggle} />
    </div>
  )
}
