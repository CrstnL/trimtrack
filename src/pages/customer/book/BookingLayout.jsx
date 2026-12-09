import { Outlet, useLocation } from 'react-router-dom'
import { BookingProvider } from '../../../context/BookingContext'
import BookingSummary from '../../../components/booking/BookingSummary'

export const BOOKING_STEPS = [
  { path: '/book/services', label: 'Service' },
  { path: '/book/style', label: 'Style' },
  { path: '/book/stylist', label: 'Stylist' },
  { path: '/book/schedule', label: 'Schedule' },
  { path: '/book/review', label: 'Review' },
]

/** Figma "BOOK AN APPOINTMENT": stepper + step card on the left, summary on the right. */
export default function BookingLayout() {
  const { pathname } = useLocation()
  const current = BOOKING_STEPS.findIndex((s) => pathname.startsWith(s.path))
  const showFrame = current !== -1

  return (
    <BookingProvider>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted">Online booking</p>
        <h1 className="mb-8 text-center font-display text-5xl tracking-wide text-orange sm:text-6xl">BOOK AN APPOINTMENT</h1>
        {showFrame ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <section className="card bg-card/80 p-5 sm:p-6">
              <ol className="mb-6 grid grid-cols-5 gap-2" aria-label="Booking steps">
                {BOOKING_STEPS.map((s, i) => (
                  <li key={s.path} className="text-center">
                    <span className={`block h-1 rounded ${i <= current ? 'bg-orange' : 'bg-cream/70'}`} />
                    <span className={`mt-1 hidden text-[11px] uppercase tracking-wide sm:block ${i === current ? 'text-orange' : 'text-muted'}`}>{s.label}</span>
                  </li>
                ))}
              </ol>
              <Outlet />
            </section>
            <BookingSummary />
          </div>
        ) : <Outlet />}
      </div>
    </BookingProvider>
  )
}
