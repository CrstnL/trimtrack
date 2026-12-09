import { Navigate } from 'react-router-dom'
import { Star } from 'lucide-react'
import useAsync from '../../../hooks/useAsync'
import { listPublicStylists } from '../../../services/employees'
import { useBooking } from '../../../context/BookingContext'
import { PageLoader } from '../../../components/ui/Spinner'
import StylistAvatar from '../../../components/booking/StylistAvatar'
import StepNav from '../../../components/booking/StepNav'

/** Step 3: stylists who can perform EVERY selected service are selectable; others are greyed out. */
export default function StepStylist() {
  const { booking, update } = useBooking()
  const { data, loading } = useAsync(listPublicStylists)

  if (!booking.services.length) return <Navigate to="/book/services" replace />
  if (loading) return <PageLoader />

  const canDoAll = (st) => booking.services.every((s) => st.service_ids.includes(s.id))
  const sorted = [...data].sort((a, b) => Number(canDoAll(b)) - Number(canDoAll(a)))

  return (
    <div>
      <h2 className="mb-1 text-lg font-semibold">3. Choose your stylist.</h2>
      <p className="mb-4 text-sm text-muted">Greyed-out stylists don't offer all the services you picked.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {sorted.map((st) => {
          const ok = canDoAll(st)
          const on = booking.stylist?.id === st.id
          return (
            <button key={st.id} type="button" disabled={!ok} aria-pressed={on}
              onClick={() => update({ stylist: { id: st.id, full_name: st.full_name }, startAt: null })}
              className={`rounded-xl border p-2 text-center transition disabled:cursor-not-allowed disabled:opacity-35 ${on ? 'border-orange bg-orange text-ink' : 'border-orange/50 bg-raised hover:border-orange'}`}>
              <StylistAvatar stylist={st} className="aspect-square w-full" />
              <span className="mt-2 block text-sm font-semibold">{st.full_name}</span>
              <span className={`block text-[11px] ${on ? 'text-ink/80' : 'text-muted'}`}>{st.specialty}</span>
              <span className={`flex items-center justify-center gap-1 text-[11px] ${on ? 'text-ink/80' : 'text-muted'}`}>
                {st.years_experience} yrs{st.avg_rating && <><Star size={10} fill="currentColor" /> {st.avg_rating}</>}
              </span>
            </button>
          )
        })}
      </div>
      <StepNav back="/book/style" next="/book/schedule" nextDisabled={!booking.stylist} />
    </div>
  )
}
