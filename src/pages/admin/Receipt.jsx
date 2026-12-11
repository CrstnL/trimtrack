import { Link, useParams } from 'react-router-dom'
import useAsync from '../../hooks/useAsync'
import { getPayment } from '../../services/finance'
import { getAppointment } from '../../services/appointments'
import { getSettings } from '../../services/catalog'
import Button from '../../components/ui/Button'
import { Wordmark } from '../../components/ui/Logo'
import { PageLoader } from '../../components/ui/Spinner'
import { formatDateTime, formatPeso } from '../../utils/format'

/** Printable official receipt. "Print" uses the browser's print dialog (Save as PDF works too). */
export default function Receipt() {
  const { id } = useParams()
  const { data, loading, error } = useAsync(async () => {
    const payment = await getPayment(id)
    const [appt, shop] = await Promise.all([getAppointment(payment.appointment_id), getSettings()])
    return { payment, appt, shop }
  }, [id])

  if (loading) return <PageLoader />
  if (error) return <p className="text-red-400">{error}</p>
  const { payment: p, appt: a, shop } = data
  if (p.status === 'unpaid') return <p className="text-muted">This payment has not been recorded yet, so there is no receipt.</p>

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 flex justify-between gap-2 print:hidden">
        <Link to="/admin/payments"><Button size="sm" variant="outline">Back</Button></Link>
        <Button size="sm" onClick={() => window.print()}>Print receipt</Button>
      </div>
      <article className="card space-y-4 p-6 text-sm print:border-0 print:bg-white print:text-black">
        <header className="text-center">
          <Wordmark />
          <p className="mt-1 text-xs text-muted print:text-black">{shop?.address}</p>
          <p className="text-xs text-muted print:text-black">{shop?.contact_number} · {shop?.email}</p>
        </header>
        <div className="flex justify-between border-y border-orange/30 py-2">
          <span>Receipt <strong>{p.receipt_no}</strong></span>
          <span className="uppercase">{p.status}</span>
        </div>
        <dl className="space-y-1">
          <Row k="Date paid" v={formatDateTime(p.paid_at)} />
          <Row k="Customer" v={a.customer_name} />
          <Row k="Appointment" v={`#${a.id} · ${formatDateTime(a.start_at)}`} />
          <Row k="Stylist" v={a.employee_name} />
          <Row k="Services" v={a.service_names} />
          <Row k="Method" v={`${p.method?.toUpperCase()}${p.reference_no ? ` · Ref ${p.reference_no}` : ''}`} />
        </dl>
        {Number(a.discount_amount) > 0 && (
          <dl className="space-y-1 border-t border-orange/30 pt-3">
            <Row k="Services total" v={formatPeso(a.total_amount)} />
            <Row k="Welcome-back discount" v={`−${formatPeso(a.discount_amount)}`} />
          </dl>
        )}
        <div className="flex justify-between border-t border-orange/30 pt-3 text-lg font-semibold">
          <span>Total paid</span><span className="text-orange print:text-black">{formatPeso(p.amount)}</span>
        </div>
        <p className="text-center text-xs text-muted print:text-black">Thank you for choosing {shop?.shop_name ?? 'TrimTrack'}!</p>
      </article>
    </div>
  )
}

const Row = ({ k, v }) => (
  <div className="flex justify-between gap-4"><dt className="text-muted print:text-black">{k}</dt><dd className="text-right">{v}</dd></div>
)
