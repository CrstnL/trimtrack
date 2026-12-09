import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { Input, PasswordInput } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import { emailRules } from '../../utils/validators'
import { HOME_BY_ROLE } from '../../constants/roles'
import ResendVerification from '../../components/auth/ResendVerification'
import { friendlyAuthError } from '../../services/authEmail'

/** One login form for every role. After login we redirect by role. /admin/login reuses it. */
export default function Login({ adminMode = false }) {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [serverError, setServerError] = useState('')
  const [unverifiedEmail, setUnverifiedEmail] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm()

  const onSubmit = async (values) => {
    setServerError('')
    setUnverifiedEmail('')
    const { error, profile } = await signIn(values)
    if (error) {
      const unverified = error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message)
      if (unverified) setUnverifiedEmail(values.email)
      setServerError(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : friendlyAuthError(error))
      return
    }
    if (adminMode && profile.role !== 'admin') {
      toast('This is not an admin account. Taking you to your dashboard.')
    }
    toast.success(`Welcome, ${profile.full_name.split(' ')[0]}!`)
    const from = location.state?.from
    navigate(from && from.startsWith(HOME_BY_ROLE[profile.role]) ? from : HOME_BY_ROLE[profile.role], { replace: true })
  }

  return (
    <div className="card mx-auto max-w-lg bg-card/90 p-6 shadow-2xl shadow-orange/10 sm:p-8">
      <h1 className="mb-6 text-center font-display text-4xl tracking-wide text-orange">{adminMode ? 'ADMIN LOG IN' : 'LOG IN'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="Email" type="email" autoComplete="email" {...register('email', emailRules)} error={errors.email} />
        <PasswordInput label="Password" autoComplete="current-password" {...register('password', { required: 'Password is required' })} error={errors.password} />
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-cream/90">
            <input type="checkbox" defaultChecked className="accent-orange" /> Remember me
          </label>
          <Link to="/forgot-password" className="text-orange hover:underline">Forgot password?</Link>
        </div>
        {serverError && <p role="alert" className="rounded border border-red-500/60 bg-red-500/10 p-2 text-sm text-red-300">{serverError}</p>}
        {unverifiedEmail && <ResendVerification email={unverifiedEmail} />}
        <div className="flex flex-wrap gap-3 pt-2">
          <Button type="submit" loading={isSubmitting}>Log in</Button>
          {!adminMode && <Link to="/register"><Button variant="outline">Create account</Button></Link>}
        </div>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {adminMode ? <Link to="/login" className="text-orange hover:underline">Customer or stylist? Log in here</Link>
          : <Link to="/admin/login" className="text-orange hover:underline">Log in as admin</Link>}
      </p>
    </div>
  )
}
