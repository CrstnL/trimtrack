import { useEffect, useState } from 'react'
import Button from '../ui/Button'
import { RESEND_COOLDOWN, friendlyAuthError, resendVerification } from '../../services/authEmail'

/**
 * "Resend verification email" button with a 60-second cooldown.
 * Supabase sends the email; we only ask it to send another one.
 */
export default function ResendVerification({ email, startCooldown = false, variant = 'outline', label = 'Resend verification email' }) {
  const [left, setLeft] = useState(startCooldown ? RESEND_COOLDOWN : 0)
  const [sending, setSending] = useState(false)
  const [note, setNote] = useState(null) // { ok: boolean, text: string }

  useEffect(() => {
    if (left <= 0) return undefined
    const t = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [left])

  const resend = async () => {
    if (!email) return setNote({ ok: false, text: 'Enter your email address first.' })
    setSending(true)
    setNote(null)
    const { error } = await resendVerification(email)
    setSending(false)
    if (error) return setNote({ ok: false, text: friendlyAuthError(error) })
    setNote({ ok: true, text: `A new verification link was sent to ${email}.` })
    setLeft(RESEND_COOLDOWN)
  }

  return (
    <div className="space-y-2">
      <Button variant={variant} onClick={resend} loading={sending} disabled={left > 0}>
        {left > 0 ? `${label} (${left}s)` : label}
      </Button>
      {note && (
        <p role="status" className={`text-sm ${note.ok ? 'text-emerald-300' : 'text-red-300'}`}>{note.text}</p>
      )}
    </div>
  )
}
