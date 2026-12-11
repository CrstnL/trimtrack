import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import useAsync from '../../hooks/useAsync'
import { getSettings, saveSettings } from '../../services/catalog'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import { PageLoader } from '../../components/ui/Spinner'
import { Input, Select } from '../../components/ui/Field'
import { required } from '../../utils/validators'

const t = (v) => (v ? v.slice(0, 5) : '')

/** Shop settings: business info (shown on the home page and receipts) and booking rules. */
export default function AdminSettings() {
  const { data, loading, error, reload } = useAsync(getSettings)
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting, isDirty } } = useForm()

  useEffect(() => {
    if (data) reset({ ...data, opening_time: t(data.opening_time), closing_time: t(data.closing_time), break_start: t(data.break_start), break_end: t(data.break_end) })
  }, [data, reset])

  const onSubmit = async (v) => {
    if (v.closing_time <= v.opening_time) return toast.error('Closing time must be after opening time')
    if (!!v.break_start !== !!v.break_end) return toast.error('Fill in both break start and break end, or leave both empty')
    if (v.break_start && v.break_end <= v.break_start) return toast.error('Break end must be after break start')
    try {
      await saveSettings({
        ...v,
        break_start: v.break_start || null, break_end: v.break_end || null,
        slot_interval_minutes: Number(v.slot_interval_minutes),
        cancellation_cutoff_hours: Number(v.cancellation_cutoff_hours),
        default_commission_rate: Number(v.default_commission_rate),
        winback_discount_percent: Number(v.winback_discount_percent),
        winback_valid_days: Number(v.winback_valid_days),
      })
      toast.success('Settings saved')
      reload()
    } catch (e) { toast.error(e.message) }
  }

  if (loading) return <PageLoader />
  if (error) return <p className="text-red-400">{error}</p>
  const breakOn = watch('break_start')

  return (
    <div>
      <PageHeader eyebrow="System" title="Settings" />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <section className="card grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-orange sm:col-span-2">Business information</h2>
          <Input label="Shop name" error={errors.shop_name} {...register('shop_name', required('Shop name'))} />
          <Input label="Contact number" {...register('contact_number')} />
          <Input label="Address" className="sm:col-span-2" {...register('address')} />
          <Input label="Email" type="email" {...register('email')} />
          <Input label="Facebook URL" type="url" {...register('facebook_url')} />
          <Input label="Instagram URL" type="url" {...register('instagram_url')} />
        </section>
        <section className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-orange sm:col-span-2 lg:col-span-4">Opening hours & booking rules</h2>
          <Input label="Opens" type="time" {...register('opening_time', { required: 'Required' })} />
          <Input label="Closes" type="time" {...register('closing_time', { required: 'Required' })} />
          <Input label="Break starts (optional)" type="time" {...register('break_start')} />
          <Input label="Break ends" type="time" disabled={!breakOn} {...register('break_end')} />
          <Select label="Time slot length" options={[15, 30, 60].map((m) => ({ value: m, label: `${m} minutes` }))} {...register('slot_interval_minutes')} />
          <Input label="Cancel allowed until (hours before)" type="number" min="0" error={errors.cancellation_cutoff_hours}
            {...register('cancellation_cutoff_hours', { required: 'Required', min: { value: 0, message: 'Cannot be negative' } })} />
          <Input label="Default commission rate (%)" type="number" min="0" max="100" step="0.01" error={errors.default_commission_rate}
            {...register('default_commission_rate', { required: 'Required', min: { value: 0, message: '0 to 100' }, max: { value: 100, message: '0 to 100' } })} />
          <p className="text-xs text-muted sm:col-span-2 lg:col-span-4">
            These rules are checked by the database when a customer books or cancels, so changing them here changes them everywhere.
          </p>
        </section>
        <section className="card grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="font-semibold text-orange sm:col-span-2">Welcome-back reminder</h2>
          <Input label="Discount (%)" type="number" min="1" max="100" step="0.01" error={errors.winback_discount_percent}
            {...register('winback_discount_percent', { required: 'Required', min: { value: 1, message: '1 to 100' }, max: { value: 100, message: '1 to 100' } })} />
          <Input label="Discount valid for (days)" type="number" min="1" max="365" error={errors.winback_valid_days}
            {...register('winback_valid_days', { required: 'Required', min: { value: 1, message: '1 to 365' }, max: { value: 365, message: '1 to 365' } })} />
          <p className="text-xs text-muted sm:col-span-2">
            30 days after a customer's last completed visit (if they have not booked again), they get an in-app notice and an email with this discount. It is applied automatically to their next booking.
          </p>
        </section>
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>Save settings</Button>
      </form>
    </div>
  )
}
