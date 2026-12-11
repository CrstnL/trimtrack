import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MailX } from 'lucide-react'
import Button from '../../components/ui/Button'
import { PageLoader } from '../../components/ui/Spinner'
import { unsubscribeByToken } from '../../services/promos'

/** Opened from the "Unsubscribe" link in the welcome-back promo email. */
export default function Unsubscribe() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const [state, setState] = useState(token ? 'working' : 'invalid')

  useEffect(() => {
    if (!token) return
    unsubscribeByToken(token).then((ok) => setState(ok ? 'done' : 'invalid')).catch(() => setState('invalid'))
  }, [token])

  if (state === 'working') return <PageLoader label="Updating your preferences…" />
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="card space-y-4 p-6 text-center sm:p-8">
        <MailX className="mx-auto text-orange" size={48} />
        <h1 className="font-display text-3xl tracking-wide text-orange">{state === 'done' ? 'UNSUBSCRIBED' : 'LINK NOT VALID'}</h1>
        <p className="text-cream">
          {state === 'done'
            ? 'You will no longer receive reminder and promo emails from TrimTrack. Booking emails are not affected.'
            : 'This unsubscribe link is not valid. You can also turn reminders off from My profile after logging in.'}
        </p>
        <p className="text-sm text-muted">Changed your mind? Turn reminders back on in My profile.</p>
        <Link to="/"><Button variant="outline">Back to home</Button></Link>
      </div>
    </div>
  )
}
