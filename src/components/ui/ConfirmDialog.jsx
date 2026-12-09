import Modal from './Modal'
import Button from './Button'

/** "Are you sure?" dialog used before deleting, cancelling or logging out. */
export default function ConfirmDialog({ open, title = 'Are you sure?', message, confirmLabel = 'Yes', cancelLabel = 'No', danger = false, loading = false, onConfirm, onCancel }) {
  return (
    <Modal open={open} onClose={onCancel} title={title} size="sm">
      {message && <p className="mb-6 text-sm text-cream/90">{message}</p>}
      <div className="flex justify-end gap-3">
        <Button variant="outline" size="sm" onClick={onCancel}>{cancelLabel}</Button>
        <Button variant={danger ? 'danger' : 'primary'} size="sm" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}
