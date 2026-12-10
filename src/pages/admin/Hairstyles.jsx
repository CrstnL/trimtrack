import { useState } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import useDebounce from '../../hooks/useDebounce'
import { deleteHairstyle, deleteHairstyleCategory, listHairstyleCategories, listHairstyles, saveHairstyle, saveHairstyleCategory } from '../../services/hairstyles'
import { listServices } from '../../services/catalog'
import { deleteHairColor, listHairColors, saveHairColor } from '../../services/hairColors'
import { uploadPublicImage } from '../../services/storage'
import PageHeader from '../../components/ui/PageHeader'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import { PageLoader } from '../../components/ui/Spinner'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { required } from '../../utils/validators'

/** Hairstyle management: photos (Supabase Storage), categories and links to services (M:N). */
export default function AdminHairstyles() {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [catsOpen, setCatsOpen] = useState(false)
  const [colorsOpen, setColorsOpen] = useState(false)
  const q = useDebounce(search)
  const cats = useAsync(listHairstyleCategories)
  const services = useAsync(() => listServices())
  const { data, loading, reload } = useAsync(() => listHairstyles({ search: q, categoryId }), [q, categoryId])

  const remove = async () => {
    try { await deleteHairstyle(toDelete.id); toast.success('Hairstyle removed'); reload() } catch (e) { toast.error(e.message) } finally { setToDelete(null) }
  }

  return (
    <div>
      <PageHeader eyebrow="Manage" title="Hairstyles" actions={<>
        <Button variant="outline" size="sm" onClick={() => setColorsOpen(true)}>Hair colors</Button>
        <Button variant="outline" size="sm" onClick={() => setCatsOpen(true)}>Categories</Button>
        <Button size="sm" onClick={() => setEditing({})}><Plus size={14} /> Add hairstyle</Button>
      </>} />
      <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search hairstyles…">
        <Select label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} placeholder="All" options={(cats.data ?? []).map((c) => ({ value: c.id, label: c.name }))} />
      </SearchFilterBar>
      {loading ? <PageLoader /> : !data?.length ? <EmptyState title="No hairstyles yet" /> : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {data.map((h) => (
            <div key={h.id} className={`card overflow-hidden ${h.is_active ? '' : 'opacity-50'}`}>
              <img src={h.image_url} alt={h.name} className="aspect-square w-full object-cover" />
              <div className="p-3">
                <p className="font-semibold">{h.name}</p>
                <p className="text-xs uppercase text-orange">{h.category?.name}{!h.is_active && ' · inactive'}</p>
                <p className="mt-1 text-xs text-muted">{h.links.length} linked service(s)</p>
                <div className="mt-2 flex gap-3">
                  <button onClick={() => setEditing(h)} className="text-orange" aria-label={`Edit ${h.name}`}><Pencil size={16} /></button>
                  <button onClick={() => setToDelete(h)} className="text-muted hover:text-red-400" aria-label={`Delete ${h.name}`}><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {editing && <HairstyleForm h={editing} categories={cats.data ?? []} services={services.data ?? []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
      <ConfirmDialog open={!!toDelete} danger title="Remove hairstyle" confirmLabel="Remove" message={`Remove "${toDelete?.name}" from the gallery? Past bookings keep their record.`} onCancel={() => setToDelete(null)} onConfirm={remove} />
      <Modal open={catsOpen} onClose={() => setCatsOpen(false)} title="Hairstyle categories">
        <CategoryList categories={cats.data ?? []} reload={cats.reload} />
      </Modal>
      <Modal open={colorsOpen} onClose={() => setColorsOpen(false)} title="Hair colors">
        <HairColorList />
      </Modal>
    </div>
  )
}

function HairstyleForm({ h, categories, services, onClose, onSaved }) {
  const [serviceIds, setServiceIds] = useState(h.links?.map((l) => l.service_id) ?? [])
  const [imageUrl, setImageUrl] = useState(h.image_url ?? '')
  const [uploading, setUploading] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { category_id: h.category_id ?? '', name: h.name ?? '', description: h.description ?? '', is_active: h.is_active ?? true },
  })
  const onFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try { setImageUrl(await uploadPublicImage('hairstyles', 'gallery', file)) } catch (err) { toast.error(err.message) } finally { setUploading(false) }
  }
  const submit = async (v) => {
    if (!imageUrl) return toast.error('Please upload a picture')
    try {
      await saveHairstyle({ ...h, ...v, category_id: Number(v.category_id), image_url: imageUrl }, serviceIds)
      toast.success(h.id ? 'Hairstyle updated' : 'Hairstyle added')
      onSaved()
    } catch (e) { toast.error(e.message) }
  }
  const toggle = (id) => setServiceIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  return (
    <Modal open onClose={onClose} title={h.id ? 'Edit hairstyle' : 'Add hairstyle'} size="lg">
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-[180px_1fr]" noValidate>
        <div>
          {imageUrl ? <img src={imageUrl} alt="" className="aspect-square w-full rounded-lg object-cover" /> : <div className="grid aspect-square place-items-center rounded-lg border border-dashed border-orange/50 text-xs text-muted">No picture</div>}
          <label className="mt-2 block cursor-pointer text-center text-sm text-orange hover:underline">
            {uploading ? 'Uploading…' : 'Upload picture'}
            <input type="file" accept="image/*" className="sr-only" onChange={onFile} disabled={uploading} />
          </label>
        </div>
        <div className="space-y-4">
          <Input label="Name" {...register('name', required('Name'))} error={errors.name} />
          <Select label="Category" placeholder="Select…" options={categories.map((c) => ({ value: c.id, label: c.name }))} {...register('category_id', required('Category'))} error={errors.category_id} />
          <Textarea label="Description" {...register('description')} />
          <fieldset>
            <legend className="label">Linked services</legend>
            <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
              {services.map((s) => (
                <button type="button" key={s.id} onClick={() => toggle(s.id)}
                  className={`rounded border px-2 py-1 text-xs ${serviceIds.includes(s.id) ? 'border-orange bg-orange text-ink' : 'border-orange/40 text-cream'}`}>
                  {s.name} <span className="opacity-70">({s.category?.name?.split(' ')[0]})</span>
                </button>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-orange" {...register('is_active')} /> Show in gallery</label>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" loading={isSubmitting}>Save</Button></div>
        </div>
      </form>
    </Modal>
  )
}

function CategoryList({ categories, reload }) {
  const [name, setName] = useState('')
  const [toDelete, setToDelete] = useState(null)
  return (
    <>
      <ul className="mb-4 divide-y divide-orange/15">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center justify-between py-2 text-sm">{c.name}
            <button onClick={() => setToDelete(c)} className="text-muted hover:text-red-400" aria-label="Delete"><Trash2 size={15} /></button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Input className="flex-1" placeholder="New category" value={name} onChange={(e) => setName(e.target.value)} />
        <Button size="sm" onClick={async () => { if (!name.trim()) return; try { await saveHairstyleCategory({ name: name.trim() }); setName(''); reload() } catch (e) { toast.error(e.message) } }}>Add</Button>
      </div>
      <ConfirmDialog open={!!toDelete} danger title="Delete category" confirmLabel="Delete" message={`Delete "${toDelete?.name}"?`} onCancel={() => setToDelete(null)}
        onConfirm={async () => { try { await deleteHairstyleCategory(toDelete.id); reload() } catch (e) { toast.error(e.message) } setToDelete(null) }} />
    </>
  )
}

/** Colors customers can pick when they book a service marked "Hair coloring service". */
function HairColorList() {
  const { data, loading, reload } = useAsync(listHairColors)
  const [name, setName] = useState('')
  const [hex, setHex] = useState('#6B3E26')
  const [toDelete, setToDelete] = useState(null)
  const run = async (fn, msg) => { try { await fn(); if (msg) toast.success(msg); reload() } catch (e) { toast.error(e.message) } }
  const add = () => {
    if (!name.trim()) return toast.error('Enter a color name')
    run(async () => { await saveHairColor({ name, hex_code: hex, sort_order: (data?.length ?? 0) + 1 }); setName('') }, 'Hair color added')
  }
  return (
    <>
      <p className="mb-3 text-xs text-muted">Shown to customers who book a hair coloring service. Hidden colors stay on past bookings.</p>
      {loading ? <PageLoader /> : (
        <ul className="mb-4 max-h-80 divide-y divide-orange/15 overflow-y-auto">
          {(data ?? []).map((c) => (
            <li key={c.id} className={`flex items-center gap-3 py-2 text-sm ${c.is_active ? '' : 'opacity-50'}`}>
              <span className="size-6 shrink-0 rounded-full border border-cream/40" style={{ backgroundColor: c.hex_code }} aria-hidden="true" />
              <span className="flex-1">{c.name} <span className="text-xs text-muted">{c.hex_code}</span></span>
              <button onClick={() => run(() => saveHairColor({ ...c, is_active: !c.is_active }), c.is_active ? 'Color hidden' : 'Color shown')}
                className="text-xs text-orange hover:underline">{c.is_active ? 'Hide' : 'Show'}</button>
              <button onClick={() => setToDelete(c)} className="text-muted hover:text-red-400" aria-label={`Delete ${c.name}`}><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-2">
        <label className="shrink-0">
          <span className="label">Color</span>
          <input type="color" value={hex} onChange={(e) => setHex(e.target.value)} className="h-10 w-12 cursor-pointer rounded border border-orange/60 bg-raised p-1" aria-label="Pick color" />
        </label>
        <Input className="flex-1" label="Name" placeholder="e.g. Rose Gold" value={name} onChange={(e) => setName(e.target.value)} />
        <Button size="sm" onClick={add}>Add</Button>
      </div>
      <ConfirmDialog open={!!toDelete} danger title="Delete hair color" confirmLabel="Delete"
        message={`Delete "${toDelete?.name}"? Past bookings with this color will no longer show it. Use Hide to keep it on old bookings.`}
        onCancel={() => setToDelete(null)} onConfirm={() => { run(() => deleteHairColor(toDelete.id), 'Hair color deleted'); setToDelete(null) }} />
    </>
  )
}
