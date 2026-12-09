import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Trash2 } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import useDebounce from '../../hooks/useDebounce'
import { createEmployeeAccount, deleteEmployee, listEmployees, listPerformance, setUserActive } from '../../services/employees'
import { getSettings, listServices } from '../../services/catalog'
import PageHeader from '../../components/ui/PageHeader'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import DataTable from '../../components/ui/DataTable'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import StylistAvatar from '../../components/booking/StylistAvatar'
import { Input, PasswordInput, Select, Textarea } from '../../components/ui/Field'
import { emailRules, passwordRules, phoneRules, required } from '../../utils/validators'

/** Employee management: list + performance, add (creates a login), activate/deactivate, delete. */
export default function AdminEmployees() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const [toToggle, setToToggle] = useState(null)
  const [busy, setBusy] = useState(false)
  const q = useDebounce(search)
  const { data, loading, error, reload } = useAsync(() => listEmployees({ search: q, status }), [q, status])
  const perf = useAsync(listPerformance)
  const perfOf = (id) => perf.data?.find((p) => p.employee_id === id) ?? {}

  const toggle = async () => {
    setBusy(true)
    try {
      await setUserActive(toToggle.profile.id, !toToggle.is_active)
      toast.success(toToggle.is_active ? 'Employee deactivated (login blocked)' : 'Employee activated')
      reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false); setToToggle(null) }
  }
  const remove = async () => {
    setBusy(true)
    try { await deleteEmployee(toDelete.id); toast.success('Employee deleted'); reload() }
    catch (e) { toast.error(e.message) } finally { setBusy(false); setToDelete(null) }
  }

  const columns = [
    { key: 'name', label: 'Employee', render: (e) => (
      <Link to={`/admin/employees/${e.id}`} className="flex items-center gap-3 text-left hover:text-orange">
        <StylistAvatar stylist={{ full_name: e.profile.full_name, photo_url: e.photo_url || e.profile.avatar_url }} className="size-10 shrink-0 text-base" />
        <span><span className="block font-semibold">{e.profile.full_name}</span><span className="text-xs text-muted">{e.profile.email}</span></span>
      </Link>) },
    { key: 'specialty', label: 'Specialty', render: (e) => e.specialty || '—' },
    { key: 'commission_rate', label: 'Commission', render: (e) => `${Number(e.commission_rate)}%` },
    { key: 'completed', label: 'Completed', render: (e) => perfOf(e.id).completed_services ?? 0 },
    { key: 'upcoming', label: 'Upcoming', render: (e) => perfOf(e.id).upcoming ?? 0 },
    { key: 'is_active', label: 'Status', render: (e) => (
      <button onClick={() => setToToggle(e)} className={`rounded border px-2 py-0.5 text-xs ${e.is_active ? 'border-green-500/60 text-green-400' : 'border-zinc-500 text-zinc-400'}`}>
        {e.is_active ? 'Active' : 'Inactive'}
      </button>) },
    { key: 'actions', label: 'Actions', render: (e) => (
      <div className="flex items-center gap-3">
        <Link to={`/admin/employees/${e.id}`} className="text-xs font-semibold uppercase text-orange hover:underline">Manage</Link>
        <button onClick={() => setToDelete(e)} aria-label={`Delete ${e.profile.full_name}`} className="text-muted hover:text-red-400"><Trash2 size={16} /></button>
      </div>) },
  ]

  return (
    <div>
      <PageHeader eyebrow="Manage" title="Employees" subtitle={data ? `${data.length} employee(s)` : ''}
        actions={<Button size="sm" onClick={() => setAdding(true)}><Plus size={14} /> Add employee</Button>} />
      <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search by name…">
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All"
          options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
      </SearchFilterBar>
      {error ? <p className="text-red-400">{error}</p> : <DataTable columns={columns} rows={data} loading={loading} empty="No employees found" />}

      {adding && <AddEmployee onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); perf.reload() }} />}
      <ConfirmDialog open={!!toToggle} loading={busy} title={toToggle?.is_active ? 'Deactivate employee' : 'Activate employee'}
        message={toToggle?.is_active
          ? `${toToggle?.profile.full_name} will no longer be able to log in or receive new bookings. Existing appointments stay on record.`
          : `${toToggle?.profile.full_name} will be able to log in and receive bookings again.`}
        onCancel={() => setToToggle(null)} onConfirm={toggle} />
      <ConfirmDialog open={!!toDelete} danger loading={busy} title="Delete employee" confirmLabel="Delete"
        message={`Delete ${toDelete?.profile.full_name}? Employees with appointment history cannot be deleted. Deactivate them instead.`}
        onCancel={() => setToDelete(null)} onConfirm={remove} />
    </div>
  )
}

function AddEmployee({ onClose, onSaved }) {
  const services = useAsync(() => listServices({ status: 'active' }))
  const settings = useAsync(getSettings)
  const [serviceIds, setServiceIds] = useState([])
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { full_name: '', email: '', password: '', contact_number: '', specialty: '', years_experience: 0, commission_rate: '', bio: '' },
  })
  const flip = (id) => setServiceIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))

  const onSubmit = async (v) => {
    if (!serviceIds.length) return toast.error('Pick at least one service this employee can do')
    try {
      await createEmployeeAccount({
        ...v,
        years_experience: Number(v.years_experience),
        commission_rate: v.commission_rate === '' ? Number(settings.data?.default_commission_rate ?? 40) : Number(v.commission_rate),
        service_ids: serviceIds,
      })
      toast.success('Employee account created')
      onSaved()
    } catch (e) { toast.error(e.message) }
  }

  return (
    <Modal open onClose={onClose} title="Add employee" size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
        <Input label="Full name" error={errors.full_name} {...register('full_name', required('Full name'))} />
        <Input label="Email (login)" type="email" error={errors.email} {...register('email', emailRules)} />
        <PasswordInput label="Temporary password" error={errors.password} {...register('password', passwordRules)} />
        <Input label="Contact number" error={errors.contact_number} {...register('contact_number', phoneRules)} />
        <Input label="Specialty" placeholder="e.g. Fades, Hair color" {...register('specialty')} />
        <Input label="Years of experience" type="number" min="0" error={errors.years_experience} {...register('years_experience', { min: { value: 0, message: 'Cannot be negative' } })} />
        <Input label={`Commission rate % (default ${Number(settings.data?.default_commission_rate ?? 40)})`} type="number" min="0" max="100" step="0.01"
          error={errors.commission_rate} {...register('commission_rate', { min: { value: 0, message: '0 to 100' }, max: { value: 100, message: '0 to 100' } })} />
        <Textarea label="Short bio" className="sm:col-span-2" {...register('bio')} />
        <fieldset className="sm:col-span-2">
          <legend className="label">Services offered</legend>
          <div className="grid max-h-48 gap-2 overflow-y-auto sm:grid-cols-2">
            {(services.data ?? []).map((s) => (
              <label key={s.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="accent-orange" checked={serviceIds.includes(s.id)} onChange={() => flip(s.id)} />
                {s.name} <span className="text-xs text-muted">({s.category?.name})</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-xs text-muted sm:col-span-2">A default Monday to Saturday schedule is created. You can change it on the employee page.</p>
        <div className="flex justify-end gap-3 sm:col-span-2">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" loading={isSubmitting}>Create account</Button>
        </div>
      </form>
    </Modal>
  )
}
