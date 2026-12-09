import { useState } from 'react'
import toast from 'react-hot-toast'
import { Plus, Trash2 } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { getMyEmployee } from '../../services/employees'
import { createRequest, deleteRequest, listBlocks, listRequests } from '../../services/schedules'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DataTable from '../../components/ui/DataTable'
import StatusBadge from '../../components/ui/StatusBadge'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { PageLoader } from '../../components/ui/Spinner'
import { DAYS } from '../../constants/statuses'
import { formatClock, formatDateTime } from '../../utils/format'

/** Employee schedule: weekly hours (set by admin), blocked times, and requests for changes / time off. */
export default function EmployeeSchedule() {
  const { profile } = useAuth()
  const me = useAsync(() => getMyEmployee(profile.id), [profile.id])
  const blocks = useAsync(() => listBlocks({ from: new Date().toISOString() }))
  const reqs = useAsync(() => listRequests())
  const [open, setOpen] = useState(false)
  const [toDelete, setToDelete] = useState(null)

  if (me.loading) return <PageLoader />
  if (me.error) return <p className="text-red-400">{me.error}</p>
  const sched = me.data.schedules

  const remove = async () => {
    try { await deleteRequest(toDelete.id); toast.success('Request withdrawn'); reqs.reload() } catch (e) { toast.error(e.message) } finally { setToDelete(null) }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Work hours" title="My schedule" actions={<Button size="sm" onClick={() => setOpen(true)}><Plus size={14} /> New request</Button>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-orange">Weekly hours</h2>
          <ul className="divide-y divide-orange/15 text-sm">
            {DAYS.map((d, i) => {
              const s = sched.find((x) => x.day_of_week === i)
              return (
                <li key={d} className="flex justify-between py-2">
                  <span>{d}</span>
                  <span className={s ? '' : 'text-muted'}>{s ? `${formatClock(s.start_time)} – ${formatClock(s.end_time)}` : 'Day off'}</span>
                </li>
              )
            })}
          </ul>
          <p className="mt-3 text-xs text-muted">Only the admin can change these. Send a request if you need a change.</p>
        </section>
        <section className="card p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-orange">Upcoming blocked times</h2>
          {!blocks.data?.length ? <p className="text-sm text-muted">None.</p> : (
            <ul className="divide-y divide-orange/15 text-sm">
              {blocks.data.map((b) => (
                <li key={b.id} className="py-2">
                  <p className="font-semibold">{b.reason} {!b.employee_id && <span className="text-xs text-orange">(whole shop)</span>}</p>
                  <p className="text-xs text-muted">{formatDateTime(b.start_at)} – {formatDateTime(b.end_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-orange">My requests</h2>
        <DataTable rows={reqs.data} loading={reqs.loading} empty="You have not sent any requests" columns={[
          { key: 'request_type', label: 'Type', render: (r) => (r.request_type === 'time_off' ? 'Time off' : 'Schedule change') },
          { key: 'when', label: 'When', render: (r) => `${formatDateTime(r.start_at)} – ${formatDateTime(r.end_at)}` },
          { key: 'reason', label: 'Reason' },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          { key: 'actions', label: 'Actions', render: (r) => r.status === 'pending'
              ? <button onClick={() => setToDelete(r)} aria-label="Withdraw request" className="text-muted hover:text-red-400"><Trash2 size={16} /></button> : '—' },
        ]} />
      </section>
      {open && <RequestForm employeeId={me.data.id} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); reqs.reload() }} />}
      <ConfirmDialog open={!!toDelete} danger title="Withdraw request" confirmLabel="Withdraw" message="Withdraw this pending request?"
        onCancel={() => setToDelete(null)} onConfirm={remove} />
    </div>
  )
}

function RequestForm({ employeeId, onClose, onSaved }) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
  const [f, setF] = useState({ request_type: 'time_off', from: `${today}T08:00`, to: `${today}T20:00`, reason: '' })
  const [saving, setSaving] = useState(false)
  const save = async (e) => {
    e.preventDefault()
    if (f.to <= f.from) return toast.error('End must be after start')
    if (!f.reason.trim()) return toast.error('Please give a reason')
    setSaving(true)
    try {
      await createRequest({
        employee_id: employeeId, request_type: f.request_type, reason: f.reason.trim(),
        start_at: new Date(`${f.from}:00+08:00`).toISOString(), end_at: new Date(`${f.to}:00+08:00`).toISOString(),
      })
      toast.success('Request sent to the admin')
      onSaved()
    } catch (err) { toast.error(err.message) } finally { setSaving(false) }
  }
  return (
    <Modal open onClose={onClose} title="Schedule request">
      <form onSubmit={save} className="space-y-4">
        <Select label="Type" value={f.request_type} onChange={(e) => setF({ ...f, request_type: e.target.value })}
          options={[{ value: 'time_off', label: 'Time off / leave' }, { value: 'schedule_change', label: 'Schedule change' }]} />
        <Input label="From" type="datetime-local" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
        <Input label="To" type="datetime-local" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
        <Textarea label="Reason" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}
          placeholder={f.request_type === 'schedule_change' ? 'e.g. Can I work 10 AM to 8 PM on Mondays instead?' : 'e.g. Family event'} />
        <div className="flex justify-end gap-3">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" loading={saving}>Send request</Button>
        </div>
      </form>
    </Modal>
  )
}
