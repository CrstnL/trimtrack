import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import useAsync from '../../hooks/useAsync'
import { getEmployee, listPerformance, saveSchedule, updateEmployee } from '../../services/employees'
import { listServices } from '../../services/catalog'
import { listAppointments } from '../../services/appointments'
import { listCommissions } from '../../services/finance'
import { uploadPublicImage } from '../../services/storage'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import KpiCard from '../../components/ui/KpiCard'
import StatusBadge from '../../components/ui/StatusBadge'
import StylistAvatar from '../../components/booking/StylistAvatar'
import { PageLoader } from '../../components/ui/Spinner'
import { Input, Textarea } from '../../components/ui/Field'
import { DAYS } from '../../constants/statuses'
import { formatDateTime, formatPeso } from '../../utils/format'
import { phoneRules, required } from '../../utils/validators'
import { CalendarCheck, CheckCircle2, Clock, Wallet } from 'lucide-react'

/** One employee: edit profile, commission rate, services, weekly schedule; see performance. */
export default function EmployeeDetails() {
  const { id } = useParams()
  const emp = useAsync(() => getEmployee(id), [id])
  const perf = useAsync(listPerformance)
  const recent = useAsync(() => listAppointments({ employeeId: id, limit: 8 }), [id])
  const comm = useAsync(() => listCommissions({ employeeId: id }), [id])

  if (emp.loading) return <PageLoader />
  if (emp.error) return <p className="text-red-400">{emp.error}</p>
  const e = emp.data
  const p = perf.data?.find((x) => String(x.employee_id) === String(id)) ?? {}
  const earned = (comm.data ?? []).reduce((s, c) => s + Number(c.commission_amount), 0)
  const unpaid = (comm.data ?? []).filter((c) => c.status === 'pending').reduce((s, c) => s + Number(c.commission_amount), 0)

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Employee" title={e.profile.full_name} subtitle={`${e.profile.email} · ${e.is_active ? 'Active' : 'Inactive'}`}
        actions={<Link to="/admin/employees"><Button size="sm" variant="outline">Back to list</Button></Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Completed services" value={p.completed_services ?? 0} icon={CheckCircle2} />
        <KpiCard label="Upcoming" value={p.upcoming ?? 0} icon={Clock} />
        <KpiCard label="Commission earned" value={formatPeso(earned)} icon={Wallet} />
        <KpiCard label="Commission unpaid" value={formatPeso(unpaid)} icon={CalendarCheck} />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <ProfileForm emp={e} onSaved={emp.reload} />
        <ScheduleForm emp={e} onSaved={emp.reload} />
      </div>
      <section className="card p-5">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-orange">Recent appointments</h2>
        {recent.loading ? <PageLoader /> : !recent.data?.length ? <p className="text-sm text-muted">No appointments yet.</p> : (
          <ul className="divide-y divide-orange/15 text-sm">
            {recent.data.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link to={`/admin/appointments/${a.id}`} className="hover:text-orange">#{a.id} · {a.customer_name} · <span className="text-muted">{a.service_names}</span></Link>
                <span className="flex items-center gap-2 text-xs text-muted">{formatDateTime(a.start_at)} <StatusBadge status={a.status} /></span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function ProfileForm({ emp, onSaved }) {
  const services = useAsync(() => listServices())
  const [serviceIds, setServiceIds] = useState(emp.services.map((s) => s.service_id))
  const [photo, setPhoto] = useState(emp.photo_url)
  const [uploading, setUploading] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      full_name: emp.profile.full_name, contact_number: emp.profile.contact_number ?? '', specialty: emp.specialty ?? '',
      years_experience: emp.years_experience, commission_rate: emp.commission_rate, bio: emp.bio ?? '',
    },
  })
  const flip = (sid) => setServiceIds((ids) => (ids.includes(sid) ? ids.filter((x) => x !== sid) : [...ids, sid]))

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try { setPhoto(await uploadPublicImage('avatars', emp.profile.id, file)); toast.success('Photo uploaded. Click Save to keep it.') }
    catch (err) { toast.error(err.message) } finally { setUploading(false) }
  }

  const onSubmit = async (v) => {
    if (!serviceIds.length) return toast.error('Pick at least one service')
    try {
      await updateEmployee({
        ...v, id: emp.id, profile_id: emp.profile.id, is_active: emp.is_active, photo_url: photo,
        years_experience: Number(v.years_experience), commission_rate: Number(v.commission_rate),
      }, serviceIds)
      toast.success('Employee saved')
      onSaved()
    } catch (err) { toast.error(err.message) }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card grid gap-4 p-5 sm:grid-cols-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-orange sm:col-span-2">Profile & commission</h2>
      <div className="flex items-center gap-4 sm:col-span-2">
        <StylistAvatar stylist={{ full_name: emp.profile.full_name, photo_url: photo }} className="size-20" />
        <label className="cursor-pointer text-sm text-orange hover:underline">
          {uploading ? 'Uploading…' : 'Change photo'}
          <input type="file" accept="image/*" className="sr-only" onChange={(ev) => upload(ev.target.files?.[0])} />
        </label>
      </div>
      <Input label="Full name" error={errors.full_name} {...register('full_name', required('Full name'))} />
      <Input label="Contact number" error={errors.contact_number} {...register('contact_number', phoneRules)} />
      <Input label="Specialty" {...register('specialty')} />
      <Input label="Years of experience" type="number" min="0" {...register('years_experience', { min: 0 })} />
      <Input label="Commission rate (%)" type="number" min="0" max="100" step="0.01" error={errors.commission_rate}
        {...register('commission_rate', { required: 'Rate is required', min: { value: 0, message: '0 to 100' }, max: { value: 100, message: '0 to 100' } })} />
      <Textarea label="Bio" className="sm:col-span-2" {...register('bio')} />
      <fieldset className="sm:col-span-2">
        <legend className="label">Services offered</legend>
        <div className="grid max-h-48 gap-2 overflow-y-auto sm:grid-cols-2">
          {(services.data ?? []).map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-orange" checked={serviceIds.includes(s.id)} onChange={() => flip(s.id)} />
              {s.name} <span className="text-xs text-muted">({s.category?.name}{s.is_active ? '' : ', inactive'})</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="text-xs text-muted sm:col-span-2">A new rate only affects commissions created after saving. Past commissions keep the rate they were earned at.</p>
      <div className="sm:col-span-2"><Button type="submit" size="sm" loading={isSubmitting}>Save changes</Button></div>
    </form>
  )
}

/** Weekly working hours. Unticked day = day off. */
function ScheduleForm({ emp, onSaved }) {
  const build = () => DAYS.map((_, d) => {
    const row = emp.schedules.find((s) => s.day_of_week === d)
    return { day_of_week: d, on: !!row, start_time: row?.start_time?.slice(0, 5) ?? '08:00', end_time: row?.end_time?.slice(0, 5) ?? '20:00' }
  })
  const [rows, setRows] = useState(build)
  const [saving, setSaving] = useState(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setRows(build()), [emp])
  const set = (d, patch) => setRows((rs) => rs.map((r) => (r.day_of_week === d ? { ...r, ...patch } : r)))

  const save = async () => {
    const bad = rows.find((r) => r.on && r.end_time <= r.start_time)
    if (bad) return toast.error(`${DAYS[bad.day_of_week]}: end time must be after start time`)
    setSaving(true)
    try {
      await saveSchedule(emp.id, rows.filter((r) => r.on).map(({ day_of_week, start_time, end_time }) => ({ day_of_week, start_time, end_time })))
      toast.success('Schedule saved')
      onSaved()
    } catch (err) { toast.error(err.message) } finally { setSaving(false) }
  }

  return (
    <section className="card p-5">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-orange">Weekly schedule</h2>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.day_of_week} className="flex flex-wrap items-center gap-3 text-sm">
            <label className="flex w-32 items-center gap-2">
              <input type="checkbox" className="accent-orange" checked={r.on} onChange={(ev) => set(r.day_of_week, { on: ev.target.checked })} />
              {DAYS[r.day_of_week]}
            </label>
            {r.on ? (
              <>
                <input type="time" aria-label={`${DAYS[r.day_of_week]} start`} className="input w-32" value={r.start_time} onChange={(ev) => set(r.day_of_week, { start_time: ev.target.value })} />
                <span className="text-muted">to</span>
                <input type="time" aria-label={`${DAYS[r.day_of_week]} end`} className="input w-32" value={r.end_time} onChange={(ev) => set(r.day_of_week, { end_time: ev.target.value })} />
              </>
            ) : <span className="text-muted">Day off</span>}
          </div>
        ))}
      </div>
      <Button className="mt-4" size="sm" loading={saving} onClick={save}>Save schedule</Button>
    </section>
  )
}
