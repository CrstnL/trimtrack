import { format, parseISO } from 'date-fns'

const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 })

/** 1160 -> "₱1,160.00" */
export const formatPeso = (n) => peso.format(Number(n || 0)).replace('.00', '')

const toDate = (d) => (typeof d === 'string' ? parseISO(d) : d)

/** "12/8/2026, 10:34 AM" (same style as the Figma dashboard) */
export const formatDateTime = (d) => (d ? format(toDate(d), 'M/d/yyyy, h:mm a') : '—')
export const formatDate = (d) => (d ? format(toDate(d), 'MMMM d, yyyy') : '—')
export const formatShortDate = (d) => (d ? format(toDate(d), 'MMM d, yyyy') : '—')
export const formatTime = (d) => (d ? format(toDate(d), 'h:mm a') : '—')

/** "08:00:00" -> "8:00 AM" */
export const formatClock = (t) => {
  if (!t) return '—'
  const [h, m] = t.split(':').map(Number)
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return format(d, 'h:mm a')
}

/** 120 -> "2 hours", 90 -> "1 hr 30 mins" */
export const formatDuration = (mins) => {
  if (!mins) return '—'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (!h) return `${m} mins`
  if (!m) return `${h} ${h === 1 ? 'hour' : 'hours'}`
  return `${h} hr ${m} mins`
}

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
