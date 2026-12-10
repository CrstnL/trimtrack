import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

/**
 * Appointment list from the v_appointment_details view.
 * The view already limits rows: admin = all, customer = own, employee = assigned.
 */
export const listAppointments = ({ search = '', status = '', employeeId = '', customerId = '', from = '', to = '', ascending = false, limit, orderBy = 'start_at' } = {}) => {
  let q = supabase.from('v_appointment_details').select('*').order(orderBy, { ascending })
  if (search) q = q.or(`customer_name.ilike.%${search}%,employee_name.ilike.%${search}%,service_names.ilike.%${search}%`)
  if (status) q = Array.isArray(status) ? q.in('status', status) : q.eq('status', status)
  if (employeeId) q = q.eq('employee_id', employeeId)
  if (customerId) q = q.eq('customer_id', customerId)
  if (from) q = q.gte('start_at', new Date(`${from}T00:00:00+08:00`).toISOString())
  if (to) q = q.lte('start_at', new Date(`${to}T23:59:59+08:00`).toISOString())
  if (limit) q = q.limit(limit)
  return unwrap(q)
}

export const getAppointment = (id) => unwrap(supabase.from('v_appointment_details').select('*').eq('id', id).single())

/** Open / full time slots for one stylist on one day (database function). */
export const getSlots = (employeeId, date, duration) =>
  unwrap(supabase.rpc('get_available_slots', { p_employee_id: employeeId, p_date: date, p_duration: duration }))

/** Create the booking in ONE database transaction (create_booking function). Returns the new id. */
export const createBooking = (b) =>
  unwrap(
    supabase.rpc('create_booking', {
      p_employee_id: b.employeeId,
      p_start_at: b.startAt,
      p_service_ids: b.serviceIds,
      p_hairstyle_id: b.hairstyleId ?? null,
      p_hair_length: b.hairLength || null,
      p_notes: b.notes || null,
      p_reference_image_path: b.referencePath ?? null,
      p_hair_color_id: b.hairColorId ?? null,
    }),
  )

/** Change status. The database trigger checks that the change is allowed for this role. */
export const updateStatus = (id, status, reason = null) =>
  unwrap(supabase.from('appointments').update({ status, ...(reason !== null ? { status_reason: reason } : {}) }).eq('id', id))

/** Admin: move an appointment to a new start time (same length). */
export const reschedule = (id, startAt, minutes) => {
  const start = new Date(startAt)
  const end = new Date(start.getTime() + minutes * 60000)
  return unwrap(supabase.from('appointments').update({ start_at: start.toISOString(), end_at: end.toISOString() }).eq('id', id))
}

export const deleteAppointment = (id) => unwrap(supabase.from('appointments').delete().eq('id', id))

export const addReview = (appointmentId, rating, comment) =>
  unwrap(supabase.from('reviews').insert({ appointment_id: appointmentId, rating, comment }))
