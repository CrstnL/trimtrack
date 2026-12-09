import { useState } from 'react'
import toast from 'react-hot-toast'
import { Check, ImagePlus, X } from 'lucide-react'
import useAsync from '../../../hooks/useAsync'
import { listHairstyles } from '../../../services/hairstyles'
import { uploadReference } from '../../../services/storage'
import { useBooking } from '../../../context/BookingContext'
import { useAuth } from '../../../context/AuthContext'
import { PageLoader } from '../../../components/ui/Spinner'
import { Select, Textarea } from '../../../components/ui/Field'
import StepNav from '../../../components/booking/StepNav'
import { Navigate } from 'react-router-dom'

/** Step 2: hairstyle (only styles linked to the chosen services), hair length, notes, reference photo. */
export default function StepStyle() {
  const { booking, update, totals } = useBooking()
  const { user } = useAuth()
  const [uploading, setUploading] = useState(false)
  const serviceIds = booking.services.map((s) => s.id)
  const { data: styles, loading } = useAsync(() => listHairstyles({ serviceIds }), [serviceIds.join(',')])

  if (!booking.services.length) return <Navigate to="/book/services" replace />

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const path = await uploadReference(user.id, file)
      update({ referencePath: path, referenceName: file.name })
      toast.success('Reference photo uploaded')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div>
      <h2 className="mb-1 text-lg font-semibold">2. Choose your hairstyle</h2>
      <p className="mb-4 text-sm text-muted">Optional. Your barber or stylist will see the style, notes and photo.</p>

      {loading ? <PageLoader /> : styles?.length ? (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {styles.map((h) => {
            const on = booking.hairstyle?.id === h.id
            return (
              <button key={h.id} type="button" onClick={() => update({ hairstyle: on ? null : { id: h.id, name: h.name, image_url: h.image_url } })}
                aria-pressed={on} className={`relative overflow-hidden rounded-lg border-2 text-left transition ${on ? 'border-orange' : 'border-transparent hover:border-orange/60'}`}>
                <img src={h.image_url} alt="" className="aspect-square w-full object-cover" loading="lazy" />
                <span className={`block px-2 py-1.5 text-xs font-semibold ${on ? 'bg-orange text-ink' : 'bg-raised text-cream'}`}>{h.name}</span>
                <span className="block bg-raised px-2 pb-1.5 text-[10px] uppercase text-muted">{h.category?.name}</span>
                {on && <Check className="absolute right-2 top-2 rounded-full bg-orange p-0.5 text-ink" size={20} />}
              </button>
            )
          })}
        </div>
      ) : <p className="mb-6 rounded-lg border border-dashed border-orange/40 p-4 text-sm text-muted">No hairstyle options for the selected services. You can still add notes or a photo.</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Select label={`Hair length${totals.needsLength ? ' (sets the price)' : ''}`} value={booking.hairLength}
          onChange={(e) => update({ hairLength: e.target.value })} placeholder={totals.needsLength ? 'Select hair length…' : 'Not needed'}
          options={[{ value: 'short', label: 'Short' }, { value: 'medium', label: 'Medium' }, { value: 'long', label: 'Long' }]} />
        <div>
          <span className="label">Reference photo (optional)</span>
          {booking.referencePath ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-orange/60 bg-raised px-3 py-2 text-sm">
              <span className="truncate">{booking.referenceName}</span>
              <button onClick={() => update({ referencePath: null, referenceName: '' })} aria-label="Remove photo" className="text-muted hover:text-red-400"><X size={16} /></button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-orange/60 bg-raised px-3 py-2 text-sm text-muted hover:text-orange">
              <ImagePlus size={16} /> {uploading ? 'Uploading…' : 'Upload an image (max 5 MB)'}
              <input type="file" accept="image/*" className="sr-only" onChange={onFile} disabled={uploading} />
            </label>
          )}
        </div>
      </div>
      <Textarea className="mt-4" label="Haircut notes" placeholder="e.g. keep the top long, low fade, no beard trim"
        value={booking.notes} onChange={(e) => update({ notes: e.target.value })} maxLength={500} />
      <StepNav back="/book/services" next="/book/stylist" nextDisabled={totals.needsLength && !booking.hairLength} />
      {totals.needsLength && !booking.hairLength && <p className="mt-2 text-right text-xs text-amber-300">Select your hair length to continue.</p>}
    </div>
  )
}
