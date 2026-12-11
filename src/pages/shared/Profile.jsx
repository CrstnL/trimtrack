import { useState } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { changePassword, updateMyProfile } from '../../services/people'
import { uploadPublicImage } from '../../services/storage'
import PageHeader from '../../components/ui/PageHeader'
import { Input, PasswordInput, Select } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import { passwordRules, phoneRules, required } from '../../utils/validators'
import { SEX_OPTIONS } from '../../constants/statuses'
import { initials } from '../../utils/format'
import { emailRules } from '../../utils/validators'
import VerifiedBadge from '../../components/auth/VerifiedBadge'
import { friendlyAuthError, requestEmailChange } from '../../services/authEmail'
import { setMarketingOptOut } from '../../services/promos'

/** Profile + change password. Used by customers, employees and admins. */
export default function Profile({ wrap = true }) {
  const { profile, refreshProfile, user, emailVerified } = useAuth()
  const [uploading, setUploading] = useState(false)
  const info = useForm({ values: { full_name: profile?.full_name ?? '', contact_number: profile?.contact_number ?? '', sex: profile?.sex ?? '' } })
  const pw = useForm()
  const em = useForm()
  const isCustomer = profile?.role === 'customer'
  const [optOut, setOptOut] = useState(!!profile?.marketing_opt_out)
  const toggleReminders = async (e) => {
    const wantsEmails = e.target.checked
    setOptOut(!wantsEmails)
    try { await setMarketingOptOut(profile.id, !wantsEmails); await refreshProfile(); toast.success(wantsEmails ? 'Reminder emails turned on' : 'Reminder emails turned off') }
    catch (err) { setOptOut(wantsEmails); toast.error(err.message) }
  }
  const pendingEmail = user?.new_email // set by Supabase until the new address is confirmed

  const saveEmail = async ({ email }) => {
    if (email.toLowerCase() === user?.email?.toLowerCase()) return em.setError('email', { message: 'This is already your email address.' })
    const { error } = await requestEmailChange(email)
    if (error) return toast.error(friendlyAuthError(error))
    em.reset()
    toast.success(`Check ${email} and click the confirmation link to finish the change.`, { duration: 7000 })
  }

  const saveInfo = async (v) => {
    try {
      await updateMyProfile(profile.id, { ...v, avatar_url: profile.avatar_url })
      await refreshProfile()
      toast.success('Profile updated')
    } catch (e) { toast.error(e.message) }
  }

  const savePassword = async ({ password }) => {
    try { await changePassword(password); pw.reset(); toast.success('Password changed') } catch (e) { toast.error(e.message) }
  }

  const onAvatar = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadPublicImage('avatars', profile.id, file)
      await updateMyProfile(profile.id, { ...info.getValues(), avatar_url: url })
      await refreshProfile()
      toast.success('Photo updated')
    } catch (err) { toast.error(err.message) } finally { setUploading(false) }
  }

  return (
    <div className={wrap ? 'mx-auto max-w-4xl px-4 py-10 sm:px-6' : ''}>
      <PageHeader title="My profile" subtitle={profile?.email} />
      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={info.handleSubmit(saveInfo)} className="card space-y-4 p-5" noValidate>
          <div className="flex items-center gap-4">
            {profile?.avatar_url
              ? <img src={profile.avatar_url} alt="" className="size-16 rounded-full object-cover" />
              : <span className="grid size-16 place-items-center rounded-full bg-orange/20 font-display text-2xl text-orange">{initials(profile?.full_name)}</span>}
            <label className="cursor-pointer text-sm text-orange hover:underline">
              {uploading ? 'Uploading…' : 'Change photo'}
              <input type="file" accept="image/*" className="sr-only" onChange={onAvatar} disabled={uploading} />
            </label>
          </div>
          <Input label="Full name" {...info.register('full_name', required('Full name'))} error={info.formState.errors.full_name} />
          <Input label="Contact number" {...info.register('contact_number', phoneRules)} error={info.formState.errors.contact_number} />
          <Select label="Sex" placeholder="Select…" options={SEX_OPTIONS} {...info.register('sex')} />
          <Button type="submit" loading={info.formState.isSubmitting}>Save changes</Button>
        </form>
        <form onSubmit={em.handleSubmit(saveEmail)} className="card h-fit space-y-4 p-5" noValidate>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-orange">Email address</h2>
            <VerifiedBadge verified={emailVerified} />
          </div>
          <p className="break-all text-sm text-cream">{user?.email ?? profile?.email}</p>
          {pendingEmail && (
            <p role="status" className="rounded border border-amber-400/60 bg-amber-400/10 p-2 text-xs text-amber-200">
              Waiting for confirmation of <span className="font-semibold">{pendingEmail}</span>. Click the link sent to that address to finish the change.
            </p>
          )}
          {isCustomer ? (
            <>
              <Input label="New email address" type="email" autoComplete="email" {...em.register('email', emailRules)} error={em.formState.errors.email} />
              <p className="text-xs text-muted">We will email a confirmation link. Your email only changes after you click it.</p>
              <Button type="submit" variant="outline" loading={em.formState.isSubmitting}>Change email</Button>
            </>
          ) : (
            <p className="text-xs text-muted">Staff email addresses are managed by the shop admin.</p>
          )}
        </form>
        {isCustomer && (
          <section className="card h-fit space-y-2 p-5">
            <h2 className="font-semibold text-orange">Reminders and promos</h2>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" className="mt-1 accent-orange" checked={!optOut} onChange={toggleReminders} />
              <span>Email me a reminder and a discount when it has been a month since my last visit.</span>
            </label>
            <p className="text-xs text-muted">Booking emails are not affected.</p>
          </section>
        )}
        <form onSubmit={pw.handleSubmit(savePassword)} className="card h-fit space-y-4 p-5" noValidate>
          <h2 className="font-semibold text-orange">Change password</h2>
          <PasswordInput label="New password" {...pw.register('password', passwordRules)} error={pw.formState.errors.password} />
          <PasswordInput label="Confirm new password" {...pw.register('confirm', { validate: (v) => v === pw.watch('password') || 'Passwords do not match' })} error={pw.formState.errors.confirm} />
          <Button type="submit" loading={pw.formState.isSubmitting}>Update password</Button>
        </form>
      </div>
    </div>
  )
}
