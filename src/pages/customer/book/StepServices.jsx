import useAsync from '../../../hooks/useAsync'
import { listCategories, listServices } from '../../../services/catalog'
import { useBooking } from '../../../context/BookingContext'
import { PageLoader } from '../../../components/ui/Spinner'
import StepNav from '../../../components/booking/StepNav'
import { formatPeso } from '../../../utils/format'

/** Step 1: choose one or more ACTIVE services (inactive ones are hidden by RLS). */
export default function StepServices() {
  const { booking, update } = useBooking()
  const { data, loading, error } = useAsync(async () => {
    const [categories, services] = await Promise.all([listCategories(), listServices()])
    return { categories, services }
  })

  const isSelected = (id) => booking.services.some((s) => s.id === id)
  const toggle = (service) => {
    const services = isSelected(service.id) ? booking.services.filter((s) => s.id !== service.id) : [...booking.services, service]
    // changing services can invalidate the later choices
    update({ services, hairstyle: null, stylist: null, startAt: null })
  }

  if (loading) return <PageLoader />
  if (error) return <p className="text-red-400">{error}</p>

  return (
    <div>
      <h2 className="mb-1 text-lg font-semibold">1. Choose a service</h2>
      <p className="mb-4 text-sm text-muted">You can pick more than one. One stylist will do all of them.</p>
      {data.categories.map((cat) => {
        const items = data.services.filter((s) => s.category_id === cat.id)
        if (!items.length) return null
        return (
          <div key={cat.id} className="mb-6">
            <h3 className="mb-3 text-center text-sm font-semibold uppercase tracking-widest text-orange">{cat.name}</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {items.map((s) => {
                const on = isSelected(s.id)
                const from = s.length_prices?.length ? Math.min(...s.length_prices.map((l) => l.price)) : s.price
                return (
                  <button key={s.id} type="button" onClick={() => toggle(s)} aria-pressed={on}
                    className={`rounded-lg border p-3 text-center transition ${on ? 'border-orange bg-orange text-ink' : 'border-orange/60 bg-raised text-cream hover:border-orange'}`}>
                    <span className="block text-sm font-semibold">{s.name}</span>
                    <span className={`block text-xs ${on ? 'text-ink/80' : 'text-muted'}`}>
                      {s.length_prices?.length ? 'from ' : ''}{formatPeso(from)} • {s.duration_minutes} mins
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
      <StepNav next="/book/style" nextDisabled={!booking.services.length} />
    </div>
  )
}
