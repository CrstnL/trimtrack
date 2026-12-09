import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

/** KPI cards (view v_admin_dashboard_summary - one row). */
export const getDashboardSummary = () => unwrap(supabase.from('v_admin_dashboard_summary').select('*').single())

/** Paid revenue per day between two dates (view v_daily_revenue). */
export const getDailyRevenue = (from, to) =>
  unwrap(supabase.from('v_daily_revenue').select('*').gte('day', from).lte('day', to).order('day'))

/** One row per booked service in a date range (view v_service_bookings). */
export const getServiceBookings = (from, to) =>
  unwrap(supabase.from('v_service_bookings').select('*').gte('day', from).lte('day', to))
