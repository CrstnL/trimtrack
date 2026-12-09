import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

// ---------- payments (admin) ----------
export const listPayments = ({ search = '', status = '', from = '', to = '' } = {}) => {
  let q = supabase
    .from('payments')
    .select('*, appointment:appointments!inner(id, start_at, status, customer:profiles!appointments_customer_id_fkey(full_name, email))')
    .order('created_at', { ascending: false })
  if (status) q = q.eq('status', status)
  if (search) q = q.or(`receipt_no.ilike.%${search}%,reference_no.ilike.%${search}%`)
  if (from) q = q.gte('created_at', `${from}T00:00:00+08:00`)
  if (to) q = q.lte('created_at', `${to}T23:59:59+08:00`)
  return unwrap(q)
}

export const getPayment = (id) =>
  unwrap(supabase.from('payments').select('*').eq('id', id).single())

/** Mark paid. The trigger stamps paid_at, recorded_by and the receipt number. */
export const recordPayment = (id, { method, amount, reference_no }) =>
  unwrap(supabase.from('payments').update({ status: 'paid', method, amount, reference_no: reference_no || null }).eq('id', id))

export const refundPayment = (id) => unwrap(supabase.from('payments').update({ status: 'refunded' }).eq('id', id))

// ---------- commissions ----------
export const listCommissions = ({ employeeId = '', status = '', from = '', to = '', search = '' } = {}) => {
  let q = supabase.from('v_commission_details').select('*').order('created_at', { ascending: false })
  if (employeeId) q = q.eq('employee_id', employeeId)
  if (status) q = q.eq('status', status)
  if (search) q = q.ilike('employee_name', `%${search}%`)
  if (from) q = q.gte('start_at', `${from}T00:00:00+08:00`)
  if (to) q = q.lte('start_at', `${to}T23:59:59+08:00`)
  return unwrap(q)
}

export const markCommissionsPaid = (ids) => unwrap(supabase.from('commissions').update({ status: 'paid' }).in('id', ids))
