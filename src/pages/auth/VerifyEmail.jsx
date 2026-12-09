import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import Button from '../../components/ui/Button'
import ResendVerification from '../../components/auth/ResendVerification'
import { useAuth } from '../../context/AuthContext'

/**
 * Shown right after registering (and when an unverified customer tries to open
 * customer pages). Supabase has already emailed the verification link.
 */
export default function VerifyEmail() {
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { user, signOut } = useAuth()
  const justRegistered = Boolean(location.state?.justRegistered)
  const email = location.state?.email || params.get('email') || user?.email || ''

  // "Wrong email?" goes back to the form with everything filled in except the password.
  const changeEmail = async () => {
    if (user) await signOut()
    navigate('/register', { state: { values: location.state?.values ?? { email } } })
  }

  return (
    <div className="card mx-auto max-w-lg space-y-5 bg-card/90 p-6 text-center sm:p-8">
      <MailCheck className="mx-auto text-orange" size={48} />
      <h1 className="font-display text-3xl tracking-wide text-orange sm:text-4xl">VERIFY YOUR EMAIL</h1>
      {justRegistered ? (
        <p role="status" className="rounded border border-emerald-400/60 bg-emerald-400/10 p-3 text-sm text-emerald-200">
          Registration successful! Please check your email to verify your account.
        </p>
      ) : (
        <p className="text-sm text-cream">You need to verify your email address before you can use your customer account.</p>
      )}
      {email && (
        <p className="text-sm text-muted">
          We sent a verification link to <span className="font-semibold text-cream">{email}</span>.
          Click it to activate your account, then log in. Check your spam folder if you can't find it.
        </p>
      )}
      <div className="flex flex-col items-center gap-4">
        <ResendVerification email={email} startCooldown={justRegistered} />
        <button type="button" onClick={changeEmail} className="text-sm text-orange hover:underline">
          Wrong email address? Change it
        </button>
      </div>
      <div className="border-t border-orange/20 pt-4">
        <Link to="/login"><Button>Go to log in</Button></Link>
      </div>
    </div>
  )
}
