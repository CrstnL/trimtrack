import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { format, addDays } from 'date-fns'
import useAsync from '../../../hooks/useAsync'
import { getSlots } from '../../../services/appointments'
import { useBooking } from '../../../context/BookingContext'
import { PageLoader } from '../../../components/ui/Spinner'
import { Input } from '../../../components/ui/Field'
import StepNav from '../../../components/booking/StepNav'
import { formatTime } from '../../../utils/format'

/**
 * Step 4: date + time. Slots come from the get_available_slots database function,
 * which checks working hours, breaks, blocked days and existing bookings.
 */
export default function StepSchedule() {
  const { booking, update, totals } = useBooking()
  const today = format(new Date(), 'yyyy-MM-dd')
  const [date, setDate] = useState(booking.date || today)
  const { data: slots, loading, error } = useAsync(
    () => (booking.stylist ? getSlots(booking.stylist.id, date, totals.minutes) : Promise.resolve([])),
    [booking.stylist?.id, date, totals.minutes],
  )

  if (!booking.stylist) return <Navigate to="/book/stylist" replace />

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">4. Pick a date and time.</h2>
      <Input type="date" label="Date" value={date} min={today} max={format(addDays(new Date(), 60), 'yyyy-MM-dd')}
        onChange={(e) => { setDate(e.target.value); update({ date: e.target.value, startAt: null }) }} />
      <div className="mt-5">
        {loading ? <PageLoader label="Checking available times…" /> : error ? <p className="text-red-400">{error}</p>
          : !slots?.length ? <p className="rounded-lg border border-dashed border-orange/40 p-4 text-sm text-muted">{booking.stylist.full_name} is not working on this day. Please choose another date.</p>
          : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((s) => {
                const on = booking.startAt === s.slot_start
                return (
                  <button key={s.slot_start} type="button" disabled={!s.is_available} aria-pressed={on}
                    onClick={() => update({ startAt: s.slot_start, date })}
                    className={`rounded-md border px-2 py-2 text-center transition ${on ? 'border-orange bg-orange text-ink' : s.is_available ? 'border-orange/60 bg-raised hover:border-orange' : 'cursor-not-allowed border-cream/10 bg-raised/40 text-muted line-through'}`}>
                    <span className="block text-sm font-semibold">{formatTime(s.slot_start)}</span>
                    <span className="block text-[10px] uppercase">{s.is_available ? 'Open' : 'Full'}</span>
                  </button>
                )
              })}
            </div>
          )}
      </div>
      <StepNav back="/book/stylist" next="/book/review" nextDisabled={!booking.startAt} />
    </div>
  )
}
