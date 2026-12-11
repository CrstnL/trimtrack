import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { createBooking } from '../../../services/appointments'
import useAsync from '../../../hooks/useAsync'
import { discountFor, getMyActivePromo } from '../../../services/promos'
import { useBooking } from '../../../context/BookingContext'
import StepNav from '../../../components/booking/StepNav'
import ConfirmDialog from '../../../components/ui/ConfirmDialog'
import { formatPeso } from '../../../utils/format'
import HairColorSwatch from '../../../components/booking/HairColorSwatch'

/** Step 5: review, then create the booking with the create_booking database function. */
export default function StepReview() {
  const { booking, priceOf, totals } = useBooking()
  const navigate = useNavigate()
  const { data: promo } = useAsync(getMyActivePromo)
  const discount = discountFor(totals.amount, promo)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)

  if (!booking.startAt) return <Navigate to="/book/schedule" replace />

  const submit = async () => {
    setSaving(true)
    try {
      const id = await createBooking({
        employeeId: booking.stylist.id,
        startAt: booking.startAt,
        serviceIds: booking.services.map((s) => s.id),
        hairstyleId: booking.hairstyle?.id,
        hairLength: booking.hairLength,
        notes: booking.notes,
        referencePath: booking.referencePath,
        hairColorId: totals.needsColor ? booking.hairColor?.id : null,
      })
      toast.success('Booking submitted!')
      // Go to the confirmation page FIRST. The wizard is cleared there, because clearing it
      // here would make this step redirect back to step 1 before the navigation happens.
      navigate(`/book/confirmed/${id}`, { replace: true })
    } catch (e) {
      toast.error(e.message)
      setConfirming(false)
      if (e.message.includes('slot')) navigate('/book/schedule')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <h2 className="mb-1 text-lg font-semibold">5. Review details.</h2>
      <p className="mb-4 text-sm italic text-muted">Review the summary, then confirm.</p>
      <ul className="divide-y divide-orange/20 rounded-lg border border-orange/30 text-sm">
        {booking.services.map((s) => (
          <li key={s.id} className="flex justify-between px-4 py-2.5"><span>{s.name}</span><span className="text-muted">{formatPeso(priceOf(s))} • {s.duration_minutes} mins</span></li>
        ))}
        {discount > 0 && (
          <li className="flex justify-between px-4 py-2.5 text-emerald-300"><span>Welcome-back discount ({Number(promo.discount_percent)}% off)</span><span>−{formatPeso(discount)}</span></li>
        )}
        <li className="flex justify-between px-4 py-2.5 font-semibold"><span>Total to pay</span><span>{formatPeso(totals.amount - discount)}</span></li>
      </ul>
      {booking.hairstyle && (
        <div className="mt-4 flex items-center gap-3">
          <img src={booking.hairstyle.image_url} alt="" className="size-14 rounded-lg object-cover" />
          <p className="text-sm">Hairstyle: <strong>{booking.hairstyle.name}</strong></p>
        </div>
      )}
      {totals.needsColor && booking.hairColor && (
        <p className="mt-3 flex items-center gap-2 text-sm">Hair color: <HairColorSwatch name={booking.hairColor.name} hex={booking.hairColor.hex_code} className="font-semibold" /></p>
      )}
      {booking.notes && <p className="mt-3 text-sm text-muted">Notes: {booking.notes}</p>}
      {booking.referenceName && <p className="mt-1 text-sm text-muted">Reference photo: {booking.referenceName}</p>}
      <p className="mt-4 rounded-md bg-orange/10 p-3 text-xs text-cream/80">Your booking will be <strong>Pending</strong> until the shop approves it. Payment is made at the shop.</p>
      <StepNav back="/book/schedule" nextLabel="Confirm booking" onNext={() => setConfirming(true)} />
      <ConfirmDialog open={confirming} title="Confirm booking" message="Submit this booking request to the shop?"
        confirmLabel="Yes, book it" loading={saving} onCancel={() => setConfirming(false)} onConfirm={submit} />
    </div>
  )
}
