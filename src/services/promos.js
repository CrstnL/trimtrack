import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

/**
 * Welcome-back promos. The database creates them (daily job, 30 days after the last completed visit)
 * and applies them inside create_booking. The app only reads them (RLS: customers see their own).
 */
export const getMyActivePromo = () =>
  unwrap(
    supabase
      .from('customer_promos')
      .select('id, code, discount_percent, expires_at')
      .is('used_appointment_id', null)
      .gt('expires_at', new Date().toISOString())
      .order('expires_at')
      .limit(1)
      .maybeSingle(),
  )

/** Unsubscribe link from the promo email (no login needed; the token is a random secret). */
export const unsubscribeByToken = (token) => unwrap(supabase.rpc('unsubscribe_marketing', { p_token: token }))

export const setMarketingOptOut = (userId, optOut) =>
  unwrap(supabase.from('profiles').update({ marketing_opt_out: optOut }).eq('id', userId))

/** Discount in pesos for a subtotal, rounded like the database does. */
export const discountFor = (subtotal, promo) => (promo ? Math.round(subtotal * Number(promo.discount_percent)) / 100 : 0)
