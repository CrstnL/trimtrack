import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Star } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import { addReview, getAppointment } from '../../services/appointments'
import { referenceUrl } from '../../services/storage'
import PageHeader from '../../components/ui/PageHeader'
import StatusBadge from '../../components/ui/StatusBadge'
import Button from '../../components/ui/Button'
import { Textarea } from '../../components/ui/Field'
import { PageLoader } from '../../components/ui/Spinner'
import CancelBookingDialog from '../../components/booking/CancelBookingDialog'
import { formatDateTime, formatDuration } from '../../utils/format'
import HairColorSwatch from '../../components/booking/HairColorSwatch'
import BookingTotal from '../../components/booking/BookingTotal'

export default function BookingDetails() {
  const { id } = useParams()
  const { data: a, loading, error, reload } = useAsync(() => getAppointment(id), [id])
  const [refUrl, setRefUrl] = useState(null)
  const [toCancel, setToCancel] = useState(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { if (a?.reference_image_path) referenceUrl(a.reference_image_path).then(setRefUrl) }, [a])

  if (loading) return <PageLoader />
  if (error) return <p className="p-10 text-center text-red-400">{error}</p>

  const submitReview = async () => {
    setSaving(true)
    try { await addReview(a.id, rating, comment); toast.success('Thanks for your review!'); reload() }
    catch (e) { toast.error(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader eyebrow={`Booking #${a.id}`} title="Booking details" actions={<Link to="/customer"><Button variant="outline" size="sm">Back</Button></Link>} />
      <div className="grid gap-6 md:grid-cols-[1fr_260px]">
        <section className="card space-y-3 p-5 text-sm">
          <Row k="Status"><StatusBadge status={a.status} /></Row>
          {a.status_reason && <Row k="Reason">{a.status_reason}</Row>}
          <Row k="Services">{a.service_names}</Row>
          <Row k="Stylist">{a.employee_name}</Row>
          <Row k="Schedule">{formatDateTime(a.start_at)}</Row>
          <Row k="Duration">{formatDuration(a.total_minutes)}</Row>
          {a.hair_color_name && <Row k="Hair color"><HairColorSwatch name={a.hair_color_name} hex={a.hair_color_hex} /></Row>}
          {a.hair_length && <Row k="Hair length"><span className="capitalize">{a.hair_length}</span></Row>}
          {a.notes && <Row k="Notes">{a.notes}</Row>}
          <Row k="Total cost"><BookingTotal a={a} /></Row>
          <Row k="Payment"><StatusBadge status={a.payment_status} />{a.receipt_no && <span className="ml-2 text-muted">Receipt {a.receipt_no}</span>}</Row>
          <Row k="Booked on">{formatDateTime(a.created_at)}</Row>
          {['pending', 'confirmed'].includes(a.status) && (
            <div className="pt-3"><Button variant="danger" size="sm" onClick={() => setToCancel(a)}>Cancel booking</Button></div>
          )}
        </section>
        <aside className="space-y-4">
          {a.hairstyle_name && (
            <figure className="card overflow-hidden">
              <img src={a.hairstyle_image} alt={a.hairstyle_name} className="aspect-square w-full object-cover" />
              <figcaption className="p-3 text-center text-sm">Hairstyle: <strong>{a.hairstyle_name}</strong></figcaption>
            </figure>
          )}
          {refUrl && (
            <figure className="card overflow-hidden">
              <img src={refUrl} alt="Your reference" className="aspect-square w-full object-cover" />
              <figcaption className="p-3 text-center text-sm">Your reference photo</figcaption>
            </figure>
          )}
        </aside>
      </div>
      {a.status === 'completed' && (
        <section className="card mt-6 p-5">
          <h2 className="mb-3 font-semibold text-orange">Rate your service</h2>
          {a.rating ? <p className="flex items-center gap-1 text-sm">You rated this {a.rating} <Star size={14} className="text-orange" fill="currentColor" /></p> : (
            <>
              <div className="mb-3 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setRating(n)} aria-label={`${n} stars`} className="text-orange">
                    <Star size={26} fill={n <= rating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
              <Textarea placeholder="Tell us how it went (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button className="mt-3" size="sm" loading={saving} onClick={submitReview}>Submit review</Button>
            </>
          )}
        </section>
      )}
      <CancelBookingDialog booking={toCancel} onClose={() => setToCancel(null)} onDone={reload} />
    </div>
  )
}

function Row({ k, children }) {
  return <div className="flex justify-between gap-4 border-b border-orange/10 pb-2"><span className="text-muted">{k}</span><span className="text-right">{children}</span></div>
}
