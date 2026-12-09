import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  addDays, addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek, subDays, subMonths, subWeeks,
} from 'date-fns'
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import { listAppointments } from '../../services/appointments'
import { listEmployees } from '../../services/employees'
import { createBlock, deleteBlock, listBlocks, listRequests, reviewRequest } from '../../services/schedules'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/ui/PageHeader'
import Tabs from '../../components/ui/Tabs'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DataTable from '../../components/ui/DataTable'
import StatusBadge from '../../components/ui/StatusBadge'
import { Input, Select } from '../../components/ui/Field'
import { PageLoader } from '../../components/ui/Spinner'
import { STATUS_COLORS } from '../../components/charts/Charts'
import { formatDateTime, formatTime } from '../../utils/format'

const ymd = (d) => format(d, 'yyyy-MM-dd')
const manilaDay = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })

/** Calendar & scheduling: appointment calendar, blocked times (holidays/breaks) and employee schedule requests. */
export default function AdminCalendar() {
  const [tab, setTab] = useState('calendar')
  const requests = useAsync(() => listRequests({ status: 'pending' }))
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Scheduling" title="Calendar" />
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'calendar', label: 'Appointments' },
        { value: 'blocks', label: 'Blocked times' },
        { value: 'requests', label: 'Schedule requests', count: requests.data?.length },
      ]} />
      {tab === 'calendar' && <AppointmentCalendar />}
      {tab === 'blocks' && <Blocks />}
      {tab === 'requests' && <Requests onChanged={requests.reload} />}
    </div>
  )
}

function AppointmentCalendar() {
  const [view, setView] = useState('week')
  const [cursor, setCursor] = useState(new Date())
  const [employeeId, setEmployeeId] = useState('')
  const emps = useAsync(() => listEmployees())

  const range = view === 'day' ? { start: cursor, end: cursor }
    : view === 'week' ? { start: startOfWeek(cursor, { weekStartsOn: 1 }), end: endOfWeek(cursor, { weekStartsOn: 1 }) }
    : { start: startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 }) }
  const from = ymd(range.start)
  const to = ymd(range.end)
  const { data, loading, error } = useAsync(
    () => listAppointments({ from, to, employeeId, ascending: true, status: ['pending', 'confirmed', 'in_progress', 'completed'] }),
    [from, to, employeeId],
  )
  const days = eachDayOfInterval(range)
  const onDay = (d) => (data ?? []).filter((a) => manilaDay(a.start_at) === ymd(d))
  const move = (dir) => {
    const fn = { day: dir > 0 ? addDays : subDays, week: dir > 0 ? addWeeks : subWeeks, month: dir > 0 ? addMonths : subMonths }[view]
    setCursor((c) => fn(c, 1))
  }
  const title = view === 'day' ? format(cursor, 'EEEE, MMM d, yyyy') : view === 'week' ? `${format(range.start, 'MMM d')} – ${format(range.end, 'MMM d, yyyy')}` : format(cursor, 'MMMM yyyy')

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-center gap-2">
          <button onClick={() => move(-1)} aria-label="Previous" className="rounded-lg border border-orange/50 p-2 text-orange hover:bg-orange/10"><ChevronLeft size={18} /></button>
          <button onClick={() => setCursor(new Date())} className="rounded-lg border border-orange/50 px-3 py-2 text-xs font-semibold uppercase text-orange hover:bg-orange/10">Today</button>
          <button onClick={() => move(1)} aria-label="Next" className="rounded-lg border border-orange/50 p-2 text-orange hover:bg-orange/10"><ChevronRight size={18} /></button>
          <h2 className="ml-2 font-display text-xl tracking-wide sm:text-2xl">{title}</h2>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Select label="View" value={view} onChange={(e) => setView(e.target.value)} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
          <Select label="Stylist" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="All stylists"
            options={(emps.data ?? []).map((e) => ({ value: e.id, label: e.profile.full_name }))} />
        </div>
      </div>
      {error && <p className="text-red-400">{error}</p>}
      {loading ? <PageLoader /> : view === 'month' ? (
        <div className="grid grid-cols-7 gap-1 text-xs">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-1 text-center font-semibold uppercase text-muted">{d}</div>)}
          {days.map((d) => {
            const list = onDay(d)
            return (
              <button key={ymd(d)} onClick={() => { setCursor(d); setView('day') }}
                className={`min-h-16 rounded-lg border p-1 text-left sm:min-h-24 sm:p-2 ${isSameDay(d, new Date()) ? 'border-orange' : 'border-orange/20'} ${isSameMonth(d, cursor) ? 'bg-card' : 'bg-ink opacity-50'} hover:border-orange`}>
                <span className="font-semibold">{format(d, 'd')}</span>
                {list.length > 0 && <span className="mt-1 block rounded bg-orange/20 px-1 text-orange">{list.length}<span className="hidden sm:inline"> appt{list.length > 1 ? 's' : ''}</span></span>}
              </button>
            )
          })}
        </div>
      ) : (
        <div className={`grid gap-3 ${view === 'week' ? 'sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7' : ''}`}>
          {days.map((d) => (
            <div key={ymd(d)} className={`card min-w-0 p-3 ${isSameDay(d, new Date()) ? 'ring-1 ring-orange' : ''}`}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-orange">{format(d, 'EEE d')}</p>
              <div className="space-y-2">
                {onDay(d).length === 0 && <p className="text-xs text-muted">No bookings</p>}
                {onDay(d).map((a) => (
                  <Link key={a.id} to={`/admin/appointments/${a.id}`} className="block rounded-lg border-l-4 bg-raised p-2 text-xs hover:bg-glow"
                    style={{ borderColor: STATUS_COLORS[a.status] }}>
                    <p className="font-semibold">{formatTime(a.start_at)} – {formatTime(a.end_at)}</p>
                    <p className="truncate">{a.customer_name}</p>
                    <p className="truncate text-muted">{a.service_names}</p>
                    <p className="truncate text-muted">with {a.employee_name}</p>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function Blocks() {
  const { profile } = useAuth()
  const emps = useAsync(() => listEmployees())
  const { data, loading, error, reload } = useAsync(() => listBlocks({ from: new Date(Date.now() - 86400000).toISOString() }))
  const [open, setOpen] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const [form, setForm] = useState({ employee_id: '', date: ymd(new Date()), start: '12:00', end: '13:00', reason: '', allDay: false })
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    const start = form.allDay ? '00:00' : form.start
    const end = form.allDay ? '23:59' : form.end
    if (end <= start) return toast.error('End time must be after start time')
    if (!form.reason.trim()) return toast.error('Enter a reason (e.g. Holiday)')
    setSaving(true)
    try {
      await createBlock({
        employee_id: form.employee_id || null,
        start_at: new Date(`${form.date}T${start}:00+08:00`).toISOString(),
        end_at: new Date(`${form.date}T${end}:00+08:00`).toISOString(),
        reason: form.reason.trim(), created_by: profile.id,
      })
      toast.success('Time blocked. Customers can no longer book it.')
      setOpen(false); reload()
    } catch (err) { toast.error(err.message) } finally { setSaving(false) }
  }
  const remove = async () => {
    try { await deleteBlock(toDelete.id); toast.success('Block removed'); reload() } catch (err) { toast.error(err.message) } finally { setToDelete(null) }
  }

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Holidays, breaks and time off. Blocked times cannot be booked.</p>
        <Button size="sm" onClick={() => setOpen(true)}><Plus size={14} /> Block time</Button>
      </div>
      {error ? <p className="text-red-400">{error}</p> : (
        <DataTable rows={data} loading={loading} empty="No upcoming blocked times" columns={[
          { key: 'who', label: 'Applies to', render: (b) => b.employee?.profile?.full_name ?? <strong className="text-orange">Whole shop</strong> },
          { key: 'start_at', label: 'From', render: (b) => formatDateTime(b.start_at) },
          { key: 'end_at', label: 'To', render: (b) => formatDateTime(b.end_at) },
          { key: 'reason', label: 'Reason' },
          { key: 'actions', label: 'Actions', render: (b) => <button onClick={() => setToDelete(b)} aria-label="Delete block" className="text-muted hover:text-red-400"><Trash2 size={16} /></button> },
        ]} />
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Block time">
        <form onSubmit={save} className="space-y-4">
          <Select label="Applies to" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} placeholder="Whole shop (closed)"
            options={(emps.data ?? []).map((e) => ({ value: e.id, label: e.profile.full_name }))} />
          <Input label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-orange" checked={form.allDay} onChange={(e) => setForm({ ...form, allDay: e.target.checked })} /> Whole day</label>
          {!form.allDay && (
            <div className="grid grid-cols-2 gap-3">
              <Input label="From" type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
              <Input label="To" type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />
            </div>
          )}
          <Input label="Reason" placeholder="e.g. Christmas Day" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <p className="text-xs text-muted">Existing bookings in this time are not cancelled automatically. Check the calendar and reschedule them if needed.</p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} danger title="Remove blocked time" confirmLabel="Remove"
        message={`Remove "${toDelete?.reason}"? That time becomes bookable again.`} onCancel={() => setToDelete(null)} onConfirm={remove} />
    </section>
  )
}

function Requests({ onChanged }) {
  const [status, setStatus] = useState('pending')
  const { data, loading, error, reload } = useAsync(() => listRequests({ status }), [status])
  const [busyId, setBusyId] = useState(null)
  const review = async (r, decision) => {
    setBusyId(r.id)
    try {
      await reviewRequest(r.id, decision)
      toast.success(decision === 'approved' ? 'Request approved' : 'Request rejected')
      reload(); onChanged()
    } catch (err) { toast.error(err.message) } finally { setBusyId(null) }
  }
  return (
    <section>
      <div className="mb-4 max-w-xs">
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All"
          options={[{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]} />
      </div>
      {error ? <p className="text-red-400">{error}</p> : (
        <DataTable rows={data} loading={loading} empty="No schedule requests" columns={[
          { key: 'employee', label: 'Employee', render: (r) => r.employee?.profile?.full_name },
          { key: 'request_type', label: 'Type', render: (r) => (r.request_type === 'time_off' ? 'Time off' : 'Schedule change') },
          { key: 'when', label: 'When', render: (r) => `${formatDateTime(r.start_at)} – ${formatDateTime(r.end_at)}` },
          { key: 'reason', label: 'Reason' },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          { key: 'actions', label: 'Actions', render: (r) => r.status === 'pending' ? (
            <div className="flex gap-2">
              <Button size="sm" loading={busyId === r.id} onClick={() => review(r, 'approved')}>Approve</Button>
              <Button size="sm" variant="danger" disabled={busyId === r.id} onClick={() => review(r, 'rejected')}>Reject</Button>
            </div>) : '—' },
        ]} />
      )}
      <p className="mt-3 text-xs text-muted">Approving a time-off request automatically blocks that time for the employee.</p>
    </section>
  )
}
