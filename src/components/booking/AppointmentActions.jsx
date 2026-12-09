import { useState } from 'react'
import toast from 'react-hot-toast'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import ConfirmDialog from '../ui/ConfirmDialog'
import { Input, Textarea } from '../ui/Field'
import { reschedule, updateStatus } from '../../services/appointments'
import { format } from 'date-fns'

/**
 * Status buttons shown for an appointment, depending on role and current status.
 * The database trigger validate_appointment_change() enforces the same rules,
 * so even a hacked button could not make an invalid change.
 */
export default function AppointmentActions({ a, role, onChanged, size = 'sm' }) {
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(null) // { status, title, message }
  const [rejectOpen, setRejectOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [moveOpen, setMoveOpen] = useState(false)
  const [newStart, setNewStart] = useState('')

  const change = async (status, why = null) => {
    setBusy(true)
    try {
      await updateStatus(a.id, status, why)
      toast.success('Appointment updated')
      onChanged?.()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
      setConfirm(null)
      setRejectOpen(false)
    }
  }

  const doReschedule = async () => {
    setBusy(true)
    try {
      await reschedule(a.id, newStart, a.total_minutes)
      toast.success('Appointment rescheduled')
      setMoveOpen(false)
      onChanged?.()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const isAdmin = role === 'admin'
  const buttons = []
  if (isAdmin && a.status === 'pending') {
    buttons.push(<Button key="ok" size={size} onClick={() => change('confirmed')} loading={busy}>Approve</Button>)
    buttons.push(<Button key="rej" size={size} variant="danger" onClick={() => setRejectOpen(true)}>Reject</Button>)
  }
  if (a.status === 'confirmed') buttons.push(<Button key="start" size={size} onClick={() => setConfirm({ status: 'in_progress', title: 'Start service', message: 'Mark this appointment as In Progress?' })}>Start</Button>)
  if (a.status === 'in_progress') buttons.push(<Button key="done" size={size} onClick={() => setConfirm({ status: 'completed', title: 'Complete service', message: 'Mark as Completed? The commission will be calculated automatically.' })}>Complete</Button>)
  if (isAdmin && ['pending', 'confirmed'].includes(a.status)) {
    buttons.push(<Button key="move" size={size} variant="outline" onClick={() => { setNewStart(format(new Date(a.start_at), "yyyy-MM-dd'T'HH:mm")); setMoveOpen(true) }}>Reschedule</Button>)
    buttons.push(<Button key="cancel" size={size} variant="danger" onClick={() => setConfirm({ status: 'cancelled', title: 'Cancel appointment', message: 'Cancel this appointment? The customer will be notified.', danger: true })}>Cancel</Button>)
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">{buttons.length ? buttons : <span className="text-xs text-muted">No actions</span>}</div>
      <ConfirmDialog open={!!confirm} title={confirm?.title} message={confirm?.message} danger={confirm?.danger} loading={busy}
        onCancel={() => setConfirm(null)} onConfirm={() => change(confirm.status, confirm.status === 'cancelled' ? 'Cancelled by the shop' : null)} />
      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="Reject booking" size="sm">
        <Textarea label="Reason (sent to the customer)" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. The stylist is unavailable at that time" />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setRejectOpen(false)}>Back</Button>
          <Button variant="danger" size="sm" loading={busy} disabled={!reason.trim()} onClick={() => change('rejected', reason.trim())}>Reject</Button>
        </div>
      </Modal>
      <Modal open={moveOpen} onClose={() => setMoveOpen(false)} title="Reschedule" size="sm">
        <Input type="datetime-local" label="New start time" value={newStart} onChange={(e) => setNewStart(e.target.value)} />
        <p className="mt-2 text-xs text-muted">Same stylist and length ({a.total_minutes} mins). The database checks working hours and conflicts.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setMoveOpen(false)}>Back</Button>
          <Button size="sm" loading={busy} disabled={!newStart} onClick={doReschedule}>Save</Button>
        </div>
      </Modal>
    </>
  )
}
