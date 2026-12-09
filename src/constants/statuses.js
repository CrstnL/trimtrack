// Status values match the CHECK constraints in supabase/schema.sql.
export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected']
export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded']
export const COMMISSION_STATUSES = ['pending', 'paid']
export const PAYMENT_METHODS = ['cash', 'gcash', 'card']
export const HAIR_LENGTHS = ['short', 'medium', 'long']
export const SEX_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
]

export const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
  unpaid: 'Unpaid',
  paid: 'Paid',
  refunded: 'Refunded',
  approved: 'Approved',
}

// One color per status so the same status always looks the same everywhere
export const STATUS_STYLES = {
  pending: 'border-amber-400/70 text-amber-300 bg-amber-400/10',
  confirmed: 'border-sky-400/70 text-sky-300 bg-sky-400/10',
  in_progress: 'border-purple-400/70 text-purple-300 bg-purple-400/10',
  completed: 'border-green-500/70 text-green-400 bg-green-500/10',
  cancelled: 'border-zinc-500 text-zinc-400 bg-zinc-500/10',
  rejected: 'border-red-500/70 text-red-400 bg-red-500/10',
  unpaid: 'border-red-500/70 text-red-400 bg-red-500/10',
  paid: 'border-green-500/70 text-green-400 bg-green-500/10',
  refunded: 'border-zinc-500 text-zinc-300 bg-zinc-500/10',
  approved: 'border-green-500/70 text-green-400 bg-green-500/10',
}

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
