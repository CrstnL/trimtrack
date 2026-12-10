import { createContext, useContext, useEffect, useMemo, useState } from 'react'

/**
 * Holds the booking wizard's choices while the customer moves between steps.
 * Saved to sessionStorage so a page refresh does not lose the booking.
 */
const BookingContext = createContext(null)
const KEY = 'trimtrack-booking'
const empty = { services: [], hairstyle: null, hairLength: '', hairColor: null, notes: '', referencePath: null, referenceName: '', stylist: null, date: '', startAt: null }

export function BookingProvider({ children }) {
  const [booking, setBooking] = useState(() => {
    try { return { ...empty, ...JSON.parse(sessionStorage.getItem(KEY)) } } catch { return empty }
  })

  useEffect(() => { sessionStorage.setItem(KEY, JSON.stringify(booking)) }, [booking])

  const update = (changes) => setBooking((b) => ({ ...b, ...changes }))
  const reset = () => setBooking(empty)

  // Price of one service, using the hair-length price when the service has one
  const priceOf = (s, hairLength = booking.hairLength) =>
    Number(s.length_prices?.find((lp) => lp.hair_length === hairLength)?.price ?? s.price)

  const totals = useMemo(() => ({
    minutes: booking.services.reduce((sum, s) => sum + s.duration_minutes, 0),
    amount: booking.services.reduce((sum, s) => sum + priceOf(s), 0),
    needsLength: booking.services.some((s) => s.length_prices?.length),
    needsColor: booking.services.some((s) => s.is_coloring_service), // a coloring service is selected
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [booking.services, booking.hairLength])

  return <BookingContext.Provider value={{ booking, update, reset, totals, priceOf }}>{children}</BookingContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useBooking = () => useContext(BookingContext)
