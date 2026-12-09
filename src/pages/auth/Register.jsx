import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { Input, PasswordInput, Select } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import { emailRules, passwordRules, phoneRules, required } from '../../utils/validators'
import { SEX_OPTIONS } from '../../constants/statuses'
import { friendlyAuthError } from '../../services/authEmail'

/** Figma "COSTUMER CREATE ACCOUNT". The database trigger creates the profile with role = customer. */
export default function Register() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [serverError, setServerError] = useState('')
  // "Wrong email? Change it" on the verify page sends the details back here (never the password)
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ defaultValues: location.state?.values })

  const onSubmit = async (values) => {
    setServerError('')
    const { data, error } = await signUp(values)
    if (error) return setServerError(friendlyAuthError(error))
    // With email confirmation on, Supabase hides whether an email is taken: it returns a user with no identities.
    if (data.user && data.user.identities?.length === 0) {
      return setServerError('An account with this email already exists. Log in, or use "Forgot password?" if you cannot remember the password.')
    }
    if (data.session) {
      // Only happens if "Confirm email" is turned off in Supabase
      toast.success('Account created. Welcome to TrimTrack!')
      return navigate('/customer')
    }
    const { full_name, email, contact_number, sex } = values
    navigate('/verify-email', { state: { justRegistered: true, email, values: { full_name, email, contact_number, sex } } })
  }

  return (
    <div className="card mx-auto max-w-lg bg-card/90 p-6 shadow-2xl shadow-orange/10 sm:p-8">
      <h1 className="mb-6 text-center font-display text-4xl tracking-wide text-orange">CREATE ACCOUNT</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="Full name" autoComplete="name" {...register('full_name', required('Full name'))} error={errors.full_name} />
        <Input label="Email" type="email" autoComplete="email" {...register('email', emailRules)} error={errors.email} />
        <Input label="Contact number" type="tel" placeholder="09XXXXXXXXX" {...register('contact_number', phoneRules)} error={errors.contact_number} />
        <Select label="Sex" placeholder="Select…" options={SEX_OPTIONS} {...register('sex', required('Sex'))} error={errors.sex} />
        <PasswordInput label="Password" autoComplete="new-password" {...register('password', passwordRules)} error={errors.password} />
        <PasswordInput label="Confirm password" autoComplete="new-password"
          {...register('confirm', { validate: (v) => v === watch('password') || 'Passwords do not match' })} error={errors.confirm} />
        {serverError && <p role="alert" className="rounded border border-red-500/60 bg-red-500/10 p-2 text-sm text-red-300">{serverError}</p>}
        <div className="flex flex-wrap gap-3 pt-2">
          <Button type="submit" loading={isSubmitting}>Create account</Button>
          <Link to="/login"><Button variant="outline">I have an account</Button></Link>
        </div>
      </form>
    </div>
  )
}
