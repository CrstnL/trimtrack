import { useState } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import useDebounce from '../../hooks/useDebounce'
import { deleteCategory, deleteService, listCategories, listServices, saveCategory, saveService, setServiceActive } from '../../services/catalog'
import PageHeader from '../../components/ui/PageHeader'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import DataTable from '../../components/ui/DataTable'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { formatPeso } from '../../utils/format'
import { positiveNumber, required } from '../../utils/validators'

/** Service management: full CRUD + categories + hair-length prices + activate/deactivate. */
export default function AdminServices() {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState(null)   // service object or {} for new
  const [toDelete, setToDelete] = useState(null)
  const [catsOpen, setCatsOpen] = useState(false)
  const q = useDebounce(search)
  const cats = useAsync(listCategories)
  const { data, loading, error, reload } = useAsync(() => listServices({ search: q, categoryId, status }), [q, categoryId, status])

  const toggle = async (s) => {
    try { await setServiceActive(s.id, !s.is_active); toast.success(s.is_active ? 'Service deactivated' : 'Service activated'); reload() } catch (e) { toast.error(e.message) }
  }
  const remove = async () => {
    try { await deleteService(toDelete.id); toast.success('Service deleted'); reload() } catch (e) { toast.error(e.message) } finally { setToDelete(null) }
  }

  const columns = [
    { key: 'name', label: 'Service', render: (s) => <div><p className="font-semibold">{s.name}</p><p className="text-xs text-muted line-clamp-1">{s.description}</p></div> },
    { key: 'category', label: 'Category', render: (s) => s.category?.name },
    { key: 'price', label: 'Price', render: (s) => s.length_prices?.length
        ? <span title="by hair length">{s.length_prices.map((l) => `${l.hair_length[0].toUpperCase()}: ${formatPeso(l.price)}`).join(' · ')}</span>
        : formatPeso(s.price) },
    { key: 'duration_minutes', label: 'Duration', render: (s) => `${s.duration_minutes} mins` },
    { key: 'is_active', label: 'Status', render: (s) => (
      <button onClick={() => toggle(s)} className={`rounded border px-2 py-0.5 text-xs ${s.is_active ? 'border-green-500/60 text-green-400' : 'border-zinc-500 text-zinc-400'}`}>
        {s.is_active ? 'Active' : 'Inactive'}
      </button>) },
    { key: 'actions', label: 'Actions', render: (s) => (
      <div className="flex gap-3">
        <button onClick={() => setEditing(s)} aria-label={`Edit ${s.name}`} className="text-orange hover:text-cream"><Pencil size={16} /></button>
        <button onClick={() => setToDelete(s)} aria-label={`Delete ${s.name}`} className="text-muted hover:text-red-400"><Trash2 size={16} /></button>
      </div>) },
  ]

  return (
    <div>
      <PageHeader eyebrow="Manage" title="Services" actions={<>
        <Button variant="outline" size="sm" onClick={() => setCatsOpen(true)}>Categories</Button>
        <Button size="sm" onClick={() => setEditing({})}><Plus size={14} /> Add service</Button>
      </>} />
      <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search services…">
        <Select label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} placeholder="All" options={(cats.data ?? []).map((c) => ({ value: c.id, label: c.name }))} />
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All" options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
      </SearchFilterBar>
      {error ? <p className="text-red-400">{error}</p> : <DataTable columns={columns} rows={data} loading={loading} empty="No services found" />}

      {editing && <ServiceForm service={editing} categories={cats.data ?? []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
      <ConfirmDialog open={!!toDelete} danger title="Delete service" confirmLabel="Delete"
        message={`Delete "${toDelete?.name}"? If it was already booked, deactivate it instead.`} onCancel={() => setToDelete(null)} onConfirm={remove} />
      <CategoryManager open={catsOpen} onClose={() => { setCatsOpen(false); cats.reload() }} categories={cats.data ?? []} reload={cats.reload} />
    </div>
  )
}

function ServiceForm({ service, categories, onClose, onSaved }) {
  const lp = (len) => service.length_prices?.find((l) => l.hair_length === len)?.price ?? ''
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      category_id: service.category_id ?? '', name: service.name ?? '', description: service.description ?? '',
      price: service.price ?? '', duration_minutes: service.duration_minutes ?? '', is_active: service.is_active ?? true, is_coloring_service: service.is_coloring_service ?? false,
      short: lp('short'), medium: lp('medium'), long: lp('long'),
    },
  })
  const submit = async (v) => {
    try {
      await saveService({ ...service, ...v, category_id: Number(v.category_id) },
        ['short', 'medium', 'long'].map((len) => ({ hair_length: len, price: Number(v[len]) || 0 })))
      toast.success(service.id ? 'Service updated' : 'Service added')
      onSaved()
    } catch (e) { toast.error(e.message) }
  }
  return (
    <Modal open onClose={onClose} title={service.id ? 'Edit service' : 'Add service'}>
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <Select label="Category" placeholder="Select…" options={categories.map((c) => ({ value: c.id, label: c.name }))} {...register('category_id', required('Category'))} error={errors.category_id} />
        <Input label="Name" {...register('name', required('Name'))} error={errors.name} />
        <Textarea label="Description" {...register('description')} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Starting price (₱)" type="number" step="0.01" {...register('price', positiveNumber('Price'))} error={errors.price} />
          <Input label="Duration (mins)" type="number" {...register('duration_minutes', positiveNumber('Duration'))} error={errors.duration_minutes} />
        </div>
        <fieldset>
          <legend className="label">Price by hair length (optional)</legend>
          <div className="grid grid-cols-3 gap-2">
            {['short', 'medium', 'long'].map((len) => <Input key={len} placeholder={len} type="number" step="0.01" min="0" {...register(len)} />)}
          </div>
        </fieldset>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-orange" {...register('is_active')} /> Active (customers can book it)</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-orange" {...register('is_coloring_service')} /> Hair coloring service (customer picks a hair color)</label>
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" loading={isSubmitting}>Save</Button></div>
      </form>
    </Modal>
  )
}

function CategoryManager({ open, onClose, categories, reload }) {
  const [name, setName] = useState('')
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const save = async () => {
    if (!name.trim()) return
    try { await saveCategory({ id: editing?.id, name: name.trim(), sort_order: editing?.sort_order ?? categories.length + 1 }); setName(''); setEditing(null); reload(); toast.success('Category saved') } catch (e) { toast.error(e.message) }
  }
  return (
    <Modal open={open} onClose={onClose} title="Service categories">
      <ul className="mb-4 divide-y divide-orange/15">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center justify-between py-2 text-sm">
            {c.name}
            <span className="flex gap-3">
              <button onClick={() => { setEditing(c); setName(c.name) }} className="text-orange" aria-label="Edit"><Pencil size={15} /></button>
              <button onClick={() => setToDelete(c)} className="text-muted hover:text-red-400" aria-label="Delete"><Trash2 size={15} /></button>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Input className="flex-1" placeholder={editing ? 'Rename category' : 'New category name'} value={name} onChange={(e) => setName(e.target.value)} />
        <Button size="sm" onClick={save}>{editing ? 'Rename' : 'Add'}</Button>
      </div>
      <ConfirmDialog open={!!toDelete} danger title="Delete category" confirmLabel="Delete" message={`Delete "${toDelete?.name}"? Categories that still have services cannot be deleted.`}
        onCancel={() => setToDelete(null)} onConfirm={async () => { try { await deleteCategory(toDelete.id); reload(); toast.success('Deleted') } catch (e) { toast.error(e.message) } setToDelete(null) }} />
    </Modal>
  )
}
