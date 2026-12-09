import { eachDayOfInterval, eachMonthOfInterval, format, parseISO, differenceInCalendarDays } from 'date-fns'
import { STATUS_LABELS } from '../constants/statuses'

/** Group by day when the range is short, by month when it is longer than ~2 months. */
export function buckets(from, to) {
  const start = parseISO(from)
  const end = parseISO(to)
  const monthly = differenceInCalendarDays(end, start) > 62
  const dates = monthly ? eachMonthOfInterval({ start, end }) : eachDayOfInterval({ start, end })
  return dates.map((d) => ({ key: format(d, monthly ? 'yyyy-MM' : 'yyyy-MM-dd'), label: format(d, monthly ? 'MMM yyyy' : 'MMM d'), monthly }))
}

const keyOf = (day, monthly) => (monthly ? day.slice(0, 7) : day.slice(0, 10))
const manilaDay = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })

export function appointmentsOverTime(appointments, from, to) {
  const b = buckets(from, to)
  const monthly = b[0]?.monthly
  return b.map(({ key, label }) => ({
    label,
    count: appointments.filter((a) => keyOf(manilaDay(a.start_at), monthly) === key && !['cancelled', 'rejected'].includes(a.status)).length,
  }))
}

export function revenueOverTime(revenueRows, from, to) {
  const b = buckets(from, to)
  const monthly = b[0]?.monthly
  return b.map(({ key, label }) => ({
    label,
    revenue: revenueRows.filter((r) => keyOf(r.day, monthly) === key).reduce((s, r) => s + Number(r.revenue), 0),
  }))
}

export function statusBreakdown(appointments) {
  const counts = {}
  appointments.forEach((a) => { counts[a.status] = (counts[a.status] ?? 0) + 1 })
  return Object.entries(counts).map(([key, value]) => ({ key, name: STATUS_LABELS[key], value }))
}

/** Popular services: cancelled and rejected bookings are NOT counted as demand. */
export function popularServices(serviceRows, top = 8) {
  const counts = {}
  serviceRows.filter((r) => !['cancelled', 'rejected'].includes(r.status)).forEach((r) => {
    const name = `${r.service_name}${r.category_name?.toLowerCase().includes('women') ? ' (W)' : ''}`
    counts[name] = (counts[name] ?? 0) + 1
  })
  return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, top)
}
