import { MailCheck, MailWarning } from 'lucide-react'

/** Shows whether Supabase Auth has confirmed this email address. */
export default function VerifiedBadge({ verified, className = '' }) {
  return verified ? (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded border border-emerald-400/70 bg-emerald-400/10 px-2 py-0.5 text-xs font-semibold text-emerald-300 ${className}`}>
      <MailCheck size={13} /> Email verified
    </span>
  ) : (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded border border-amber-400/70 bg-amber-400/10 px-2 py-0.5 text-xs font-semibold text-amber-300 ${className}`}>
      <MailWarning size={13} /> Not verified
    </span>
  )
}
