import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { friendlyAuthError, sendPasswordReset } from '../../services/authEmail'
import { Input } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import { emailRules } from '../../utils/validators'

export default function ForgotPassword() {
  const [sent, setSent] = useState(false)
  const [serverError, setServerError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm()

  const onSubmit = async ({ email }) => {
    setServerError('')
    const { error } = await sendPasswordReset(email)
    if (error) return setServerError(friendlyAuthError(error))
    setSent(true)
  }

  return (
    <div className="card mx-auto max-w-lg bg-card/90 p-6 sm:p-8">
      <h1 className="mb-2 text-center font-display text-4xl tracking-wide text-orange">FORGOT PASSWORD</h1>
      {sent ? (
        <p className="text-center text-cream">If that email has an account, a password reset link is on its way. Check your inbox (and spam folder). The link works once and expires after a while.</p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <p className="text-center text-sm text-muted">Enter your email and we will send you a link to set a new password.</p>
          <Input label="Email" type="email" {...register('email', emailRules)} error={errors.email} />
          {serverError && <p role="alert" className="text-sm text-red-400">{serverError}</p>}
          <Button type="submit" loading={isSubmitting}>Send reset link</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/login" className="text-orange hover:underline">Back to log in</Link></p>
    </div>
  )
}
