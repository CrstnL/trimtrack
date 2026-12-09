import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, MailWarning, XCircle } from 'lucide-react'
import { supabase, readAuthRedirect } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import Button from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { PageLoader } from '../../components/ui/Spinner'
import ResendVerification from '../../components/auth/ResendVerification'

/**
 * Every verification link in Supabase's emails lands here (/auth/callback).
 * Supabase checks the link on its server first, then sends the browser back with
 * either a session (link OK) or an error code (expired / invalid link).
 */
export default function AuthCallback() {
  const { refreshProfile } = useAuth()
  const [info] = useState(() => readAuthRedirect())
  const [state, setState] = useState('checking') // checking | verified | email_changed | half_changed | error | nothing
  const [email, setEmail] = useState('')

  useEffect(() => {
    let cancelled = false
    async function check() {
      if (!info) return setState('nothing')
      if (info.error || info.errorCode) return setState('error')
      if (info.message) return setState('half_changed') // secure email change: one of two links clicked
      // Wait for Supabase to finish reading the link, then confirm the user really is verified.
      const { data } = await supabase.auth.getUser()
      if (cancelled) return
      const u = data?.user
      if (!u?.email_confirmed_at) return setState(u ? 'error' : 'nothing')
      if (info.type === 'email_change') {
        await refreshProfile()
        return setState('email_changed')
      }
      // Sign-up verification: end the automatic session so the customer logs in normally.
      await supabase.auth.signOut()
      if (!cancelled) setState('verified')
    }
    check()
    return () => { cancelled = true }
    // run once for the link that opened the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [info])

  if (state === 'checking') return <PageLoader label="Verifying your email…" />

  const expired = info?.errorCode === 'otp_expired' || /expired/i.test(info?.errorDescription ?? '')

  return (
    <div className="card mx-auto max-w-lg space-y-5 bg-card/90 p-6 text-center sm:p-8">
      {state === 'verified' && (
        <>
          <CheckCircle2 className="mx-auto text-emerald-300" size={52} />
          <h1 className="font-display text-3xl tracking-wide text-orange sm:text-4xl">EMAIL VERIFIED</h1>
          <p role="status" className="text-cream">Your email address has been verified successfully. You can now log in to TrimTrack.</p>
          <Link to="/login"><Button>Log in</Button></Link>
        </>
      )}
      {state === 'email_changed' && (
        <>
          <CheckCircle2 className="mx-auto text-emerald-300" size={52} />
          <h1 className="font-display text-3xl tracking-wide text-orange sm:text-4xl">EMAIL UPDATED</h1>
          <p role="status" className="text-cream">Your new email address is confirmed. Use it the next time you log in.</p>
          <Link to="/customer/profile"><Button>Back to my profile</Button></Link>
        </>
      )}
      {state === 'half_changed' && (
        <>
          <MailWarning className="mx-auto text-orange" size={52} />
          <h1 className="font-display text-3xl tracking-wide text-orange sm:text-4xl">ONE MORE STEP</h1>
          <p className="text-cream">First link confirmed. To finish changing your email, also click the link we sent to your other email address.</p>
          <Link to="/"><Button variant="outline">Back to home</Button></Link>
        </>
      )}
      {state === 'error' && (
        <>
          <XCircle className="mx-auto text-red-400" size={52} />
          <h1 className="font-display text-3xl tracking-wide text-orange sm:text-4xl">{expired ? 'LINK EXPIRED' : 'INVALID LINK'}</h1>
          <p className="text-cream">
            {expired
              ? 'This verification link has expired or was already used. Enter your email to get a new one.'
              : 'This verification link is not valid. It may have been copied incompletely or replaced by a newer link. Enter your email to get a new one.'}
          </p>
          <p className="text-sm text-muted">If you already verified your email, you can simply log in.</p>
          <div className="mx-auto max-w-sm space-y-3 text-left">
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value.trim())} placeholder="you@example.com" />
            <ResendVerification email={email} variant="primary" label="Send new link" />
          </div>
          <Link to="/login" className="inline-block text-sm text-orange hover:underline">Go to log in</Link>
        </>
      )}
      {state === 'nothing' && (
        <>
          <MailWarning className="mx-auto text-orange" size={52} />
          <h1 className="font-display text-3xl tracking-wide text-orange sm:text-4xl">NO LINK FOUND</h1>
          <p className="text-cream">Open this page from the verification link in your email.</p>
          <Link to="/login"><Button variant="outline">Go to log in</Button></Link>
        </>
      )}
    </div>
  )
}
