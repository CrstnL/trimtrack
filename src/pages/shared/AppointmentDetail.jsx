import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import useAsync from '../../hooks/useAsync'
import { getAppointment } from '../../services/appointments'
import { referenceUrl } from '../../services/storage'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/ui/PageHeader'
import StatusBadge from '../../components/ui/StatusBadge'
import Button from '../../components/ui/Button'
import { PageLoader } from '../../components/ui/Spinner'
import AppointmentActions from '../../components/booking/AppointmentActions'
import { formatDateTime, formatDuration } from '../../utils/format'
import HairColorSwatch from '../../components/booking/HairColorSwatch'
import BookingTotal from '../../components/booking/BookingTotal'

/** Appointment details for admins and the assigned employee: request, hairstyle, reference photo, actions. */
export default function AppointmentDetail() {
  const { id } = useParams()
  const { role } = useAuth()
  const { data: a, loading, error, reload } = useAsync(() => getAppointment(id), [id])
  const [refUrl, setRefUrl] = useState(null)
  useEffect(() => { if (a?.reference_image_path) referenceUrl(a.reference_image_path).then(setRefUrl) }, [a])

  if (loading) return <PageLoader />
  if (error) return <p className="text-red-400">{error.includes('0 rows') ? 'Appointment not found or not assigned to you.' : error}</p>
  const base = role === 'admin' ? '/admin' : '/employee'

  return (
    <div>
      <PageHeader eyebrow={`Appointment #${a.id}`} title={a.customer_name}
        actions={<Link to={`${base}/appointments`}><Button size="sm" variant="outline">Back to list</Button></Link>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <section className="card space-y-3 p-5 text-sm">
          <Row k="Status"><StatusBadge status={a.status} /></Row>
          {a.status_reason && <Row k="Reason">{a.status_reason}</Row>}
          <Row k="Services">{a.service_names}</Row>
          <Row k="Schedule">{formatDateTime(a.start_at)} – {formatDateTime(a.end_at).split(', ')[1]}</Row>
          <Row k="Duration">{formatDuration(a.total_minutes)}</Row>
          <Row k="Stylist">{a.employee_name}</Row>
          <Row k="Customer">{a.customer_name}</Row>
          <Row k="Contact">{a.customer_contact || '—'} · {a.customer_email}</Row>
          <Row k="Hairstyle">{a.hairstyle_name || 'No specific style'}</Row>
          {a.hair_color_name && <Row k="Hair color"><HairColorSwatch name={a.hair_color_name} hex={a.hair_color_hex} /></Row>}
          <Row k="Hair length"><span className="capitalize">{a.hair_length || '—'}</span></Row>
          <Row k="Notes">{a.notes || '—'}</Row>
          {role === 'admin' && <Row k="Total"><BookingTotal a={a} /> <StatusBadge status={a.payment_status} className="ml-1" /></Row>}
          {role === 'admin' && a.receipt_no && <Row k="Receipt"><Link className="text-orange hover:underline" to={`/admin/payments/${a.payment_id}/receipt`}>{a.receipt_no}</Link></Row>}
          <Row k="Booked on">{formatDateTime(a.created_at)}</Row>
          <div className="pt-3"><AppointmentActions a={a} role={role} onChanged={reload} size="md" /></div>
          {role === 'admin' && a.payment_status === 'unpaid' && ['confirmed', 'in_progress', 'completed'].includes(a.status) && (
            <Link to={`/admin/payments?appointment=${a.id}`} className="inline-block text-sm text-orange hover:underline">Record payment →</Link>
          )}
        </section>
        <aside className="space-y-4">
          {a.hairstyle_image && (
            <figure className="card overflow-hidden">
              <img src={a.hairstyle_image} alt={a.hairstyle_name} className="aspect-square w-full object-cover" />
              <figcaption className="p-3 text-center text-sm">Requested style: <strong>{a.hairstyle_name}</strong></figcaption>
            </figure>
          )}
          {a.reference_image_path && (
            <figure className="card overflow-hidden">
              {refUrl ? <img src={refUrl} alt="Customer reference" className="aspect-square w-full object-cover" /> : <PageLoader />}
              <figcaption className="p-3 text-center text-sm">Customer's reference photo</figcaption>
            </figure>
          )}
        </aside>
      </div>
    </div>
  )
}

function Row({ k, children }) {
  return <div className="flex flex-col gap-1 border-b border-orange/10 pb-2 sm:flex-row sm:justify-between"><span className="text-muted">{k}</span><span className="sm:text-right">{children}</span></div>
}
