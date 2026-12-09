import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

// ---------- blocked times (holidays, breaks) ----------
export const listBlocks = ({ employeeId = '', from = '' } = {}) => {
  let q = supabase.from('schedule_blocks').select('*, employee:employees(id, profile:profiles(full_name))').order('start_at')
  if (employeeId) q = q.or(`employee_id.eq.${employeeId},employee_id.is.null`)
  if (from) q = q.gte('end_at', from)
  return unwrap(q)
}
export const createBlock = (b) => unwrap(supabase.from('schedule_blocks').insert(b))
export const deleteBlock = (id) => unwrap(supabase.from('schedule_blocks').delete().eq('id', id))

// ---------- schedule requests ----------
export const listRequests = ({ employeeId = '', status = '' } = {}) => {
  let q = supabase.from('schedule_requests').select('*, employee:employees(id, profile:profiles(full_name))').order('created_at', { ascending: false })
  if (employeeId) q = q.eq('employee_id', employeeId)
  if (status) q = q.eq('status', status)
  return unwrap(q)
}
export const createRequest = (r) => unwrap(supabase.from('schedule_requests').insert(r))
export const reviewRequest = (id, status) => unwrap(supabase.from('schedule_requests').update({ status }).eq('id', id))
export const deleteRequest = (id) => unwrap(supabase.from('schedule_requests').delete().eq('id', id))
