import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { XCircle } from 'lucide-react'
import { supabase, readAuthRedirect } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import { PasswordInput } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import { PageLoader } from '../../components/ui/Spinner'
import { passwordRules } from '../../utils/validators'

/**
 * Opened from the reset link in the email. Supabase verifies the link on its server and
 * logs the user in with a short "recovery" session; only then can a new password be saved.
 * Expired or invalid links come back with an error code instead.
 */
export default function ResetPassword() {
  const navigate = useNavigate()
  const { session, loading } = useAuth()
  const [link] = useState(() => readAuthRedirect())
  const [serverError, setServerError] = useState('')
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm()

  const onSubmit = async ({ password }) => {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return setServerError(error.message)
    toast.success('Password updated. Please log in.')
    await supabase.auth.signOut()
    navigate('/login')
  }

  if (loading) return <PageLoader label="Checking your reset link…" />

  const linkError = link?.error || link?.errorCode
  if (linkError || !session) {
    const expired = link?.errorCode === 'otp_expired' || /expired/i.test(link?.errorDescription ?? '')
    return (
      <div className="card mx-auto max-w-lg space-y-4 bg-card/90 p-6 text-center sm:p-8">
        <XCircle className="mx-auto text-red-400" size={48} />
        <h1 className="font-display text-3xl tracking-wide text-orange sm:text-4xl">
          {!linkError ? 'OPEN THE EMAIL LINK' : expired ? 'LINK EXPIRED' : 'INVALID LINK'}
        </h1>
        <p className="text-cream">
          {!linkError
            ? 'To set a new password, open this page from the reset link we emailed you.'
            : expired
              ? 'This password reset link has expired or was already used. Request a new one below.'
              : 'This password reset link is not valid. Request a new one below.'}
        </p>
        <Link to="/forgot-password"><Button>Send a new reset link</Button></Link>
      </div>
    )
  }

  return (
    <div className="card mx-auto max-w-lg bg-card/90 p-6 sm:p-8">
      <h1 className="mb-2 text-center font-display text-4xl tracking-wide text-orange">NEW PASSWORD</h1>
      <p className="mb-6 text-center text-sm text-muted">Setting a new password for <span className="text-cream">{session.user.email}</span></p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <PasswordInput label="New password" autoComplete="new-password" {...register('password', passwordRules)} error={errors.password} />
        <PasswordInput label="Confirm password" autoComplete="new-password" {...register('confirm', { validate: (v) => v === watch('password') || 'Passwords do not match' })} error={errors.confirm} />
        {serverError && <p role="alert" className="text-sm text-red-400">{serverError}</p>}
        <Button type="submit" loading={isSubmitting}>Save password</Button>
      </form>
    </div>
  )
}
