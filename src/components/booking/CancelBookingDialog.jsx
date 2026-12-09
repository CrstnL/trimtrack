import { useState } from 'react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../ui/ConfirmDialog'
import { updateStatus } from '../../services/appointments'

/** Confirmation before cancelling. The database checks the cancellation cut-off time. */
export default function CancelBookingDialog({ booking, onClose, onDone }) {
  const [saving, setSaving] = useState(false)
  return (
    <ConfirmDialog
      open={!!booking}
      danger
      title="Cancel booking"
      message={booking ? `Cancel your ${booking.service_names} booking? This cannot be undone.` : ''}
      confirmLabel="Yes, cancel it"
      loading={saving}
      onCancel={onClose}
      onConfirm={async () => {
        setSaving(true)
        try {
          await updateStatus(booking.id, 'cancelled', 'Cancelled by customer')
          toast.success('Booking cancelled')
          onDone?.()
        } catch (e) {
          toast.error(e.message)
        } finally {
          setSaving(false)
          onClose()
        }
      }}
    />
  )
}
