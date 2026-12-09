import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabaseClient'
import { PasswordInput } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import { passwordRules } from '../../utils/validators'

/** Opened from the email link. Supabase logs the user in with a recovery session first. */
export default function ResetPassword() {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm()

  const onSubmit = async ({ password }) => {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return setServerError(error.message)
    toast.success('Password updated. Please log in.')
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <div className="card mx-auto max-w-lg bg-card/90 p-6 sm:p-8">
      <h1 className="mb-6 text-center font-display text-4xl tracking-wide text-orange">NEW PASSWORD</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <PasswordInput label="New password" {...register('password', passwordRules)} error={errors.password} />
        <PasswordInput label="Confirm password" {...register('confirm', { validate: (v) => v === watch('password') || 'Passwords do not match' })} error={errors.confirm} />
        {serverError && <p role="alert" className="text-sm text-red-400">{serverError}</p>}
        <Button type="submit" loading={isSubmitting}>Save password</Button>
      </form>
    </div>
  )
}
