import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

/** Public list used by the home page and booking (view: v_public_stylists). */
export const listPublicStylists = () => unwrap(supabase.from('v_public_stylists').select('*').order('full_name'))

/** Admin list with profile info, services and performance numbers. */
export const listEmployees = ({ search = '', status = '' } = {}) => {
  let q = supabase
    .from('employees')
    .select('*, profile:profiles!inner(id, full_name, email, contact_number, is_active, avatar_url), services:employee_services(service_id)')
    .order('id')
  if (search) q = q.ilike('profile.full_name', `%${search}%`)
  if (status) q = q.eq('is_active', status === 'active')
  return unwrap(q)
}

export const getEmployee = (id) =>
  unwrap(
    supabase
      .from('employees')
      .select('*, profile:profiles(id, full_name, email, contact_number, is_active, avatar_url, sex), services:employee_services(service_id), schedules:employee_schedules(*)')
      .eq('id', id)
      .single(),
  )

/** The employee row of the logged-in barber/stylist. */
export const getMyEmployee = (profileId) =>
  unwrap(
    supabase
      .from('employees')
      .select('*, services:employee_services(service_id, service:services(name)), schedules:employee_schedules(*)')
      .eq('profile_id', profileId)
      .single(),
  )

export const listPerformance = () => unwrap(supabase.from('v_employee_performance').select('*'))

/**
 * Creating a login for another person needs the service_role key, which must never be in the browser.
 * So the admin calls a Supabase Edge Function (server side) that creates the auth user + employee row.
 */
export async function createEmployeeAccount(payload) {
  const { data, error } = await supabase.functions.invoke('admin-users', { body: { action: 'create_employee', ...payload } })
  if (error) {
    let msg = error.message
    try { msg = (await error.context.json()).error ?? msg } catch { /* keep default */ }
    throw new Error(msg)
  }
  if (data?.error) throw new Error(data.error)
  return data
}

/** Activate / deactivate any user (employee or customer) - also blocks or unblocks their login. */
export async function setUserActive(userId, isActive) {
  const { data, error } = await supabase.functions.invoke('admin-users', { body: { action: 'set_active', user_id: userId, is_active: isActive } })
  if (error) {
    let msg = error.message
    try { msg = (await error.context.json()).error ?? msg } catch { /* keep default */ }
    throw new Error(msg)
  }
  return data
}

export async function updateEmployee(emp, serviceIds) {
  await unwrap(supabase.from('profiles').update({ full_name: emp.full_name, contact_number: emp.contact_number }).eq('id', emp.profile_id))
  await unwrap(
    supabase.from('employees').update({
      specialty: emp.specialty,
      years_experience: emp.years_experience,
      bio: emp.bio,
      photo_url: emp.photo_url || null,
      commission_rate: emp.commission_rate,
      is_active: emp.is_active,
    }).eq('id', emp.id),
  )
  if (serviceIds) {
    await unwrap(supabase.from('employee_services').delete().eq('employee_id', emp.id))
    if (serviceIds.length)
      await unwrap(supabase.from('employee_services').insert(serviceIds.map((service_id) => ({ employee_id: emp.id, service_id }))))
  }
}

export const deleteEmployee = (id) => unwrap(supabase.from('employees').delete().eq('id', id))

/** Replace the weekly schedule: rows = [{ day_of_week, start_time, end_time }] */
export async function saveSchedule(employeeId, rows) {
  await unwrap(supabase.from('employee_schedules').delete().eq('employee_id', employeeId))
  if (rows.length) await unwrap(supabase.from('employee_schedules').insert(rows.map((r) => ({ ...r, employee_id: employeeId }))))
}
