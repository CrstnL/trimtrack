import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

// ---------- customers (admin) ----------
export const listCustomers = ({ search = '', status = '' } = {}) => {
  let q = supabase.from('profiles').select('*').eq('role', 'customer').order('created_at', { ascending: false })
  if (search) q = q.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`)
  if (status) q = q.eq('is_active', status === 'active')
  return unwrap(q)
}
export const getProfile = (id) => unwrap(supabase.from('profiles').select('*').eq('id', id).single())

// ---------- my profile ----------
export const updateMyProfile = (id, { full_name, contact_number, sex, avatar_url }) =>
  unwrap(supabase.from('profiles').update({ full_name, contact_number, sex: sex || null, avatar_url }).eq('id', id))

export const changePassword = (password) => unwrap(supabase.auth.updateUser({ password }))

// ---------- notifications ----------
export const listNotifications = (userId) =>
  unwrap(supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(100))
export const countUnread = (userId) =>
  unwrap(supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('is_read', false))
export const markRead = (ids) => unwrap(supabase.from('notifications').update({ is_read: true }).in('id', ids))
export const deleteNotification = (id) => unwrap(supabase.from('notifications').delete().eq('id', id))
