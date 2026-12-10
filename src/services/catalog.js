import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

// ---------- categories ----------
export const listCategories = () =>
  unwrap(supabase.from('service_categories').select('*').order('sort_order'))
export const saveCategory = (cat) =>
  cat.id
    ? unwrap(supabase.from('service_categories').update({ name: cat.name, description: cat.description, sort_order: cat.sort_order }).eq('id', cat.id))
    : unwrap(supabase.from('service_categories').insert({ name: cat.name, description: cat.description, sort_order: cat.sort_order ?? 0 }))
export const deleteCategory = (id) => unwrap(supabase.from('service_categories').delete().eq('id', id))

// ---------- services ----------
/** Services with their category and hair-length prices. RLS hides inactive ones from non-admins. */
export const listServices = ({ search = '', categoryId = '', status = '' } = {}) => {
  let q = supabase
    .from('services')
    .select('*, category:service_categories(id, name), length_prices:service_length_prices(hair_length, price)')
    .order('category_id')
    .order('name')
  if (search) q = q.ilike('name', `%${search}%`)
  if (categoryId) q = q.eq('category_id', categoryId)
  if (status) q = q.eq('is_active', status === 'active')
  return unwrap(q)
}

export async function saveService(service, lengthPrices = []) {
  const row = {
    category_id: service.category_id,
    name: service.name,
    description: service.description,
    price: service.price,
    duration_minutes: service.duration_minutes,
    is_active: service.is_active,
    is_coloring_service: service.is_coloring_service ?? false,
  }
  const saved = service.id
    ? await unwrap(supabase.from('services').update(row).eq('id', service.id).select().single())
    : await unwrap(supabase.from('services').insert(row).select().single())

  // replace hair-length prices
  await unwrap(supabase.from('service_length_prices').delete().eq('service_id', saved.id))
  const rows = lengthPrices.filter((lp) => lp.price > 0).map((lp) => ({ service_id: saved.id, hair_length: lp.hair_length, price: lp.price }))
  if (rows.length) await unwrap(supabase.from('service_length_prices').insert(rows))
  return saved
}

export const setServiceActive = (id, is_active) => unwrap(supabase.from('services').update({ is_active }).eq('id', id))
export const deleteService = (id) => unwrap(supabase.from('services').delete().eq('id', id))

// ---------- shop settings ----------
export const getSettings = () => unwrap(supabase.from('shop_settings').select('*').eq('id', 1).maybeSingle())
export const saveSettings = (settings) => {
  // eslint-disable-next-line no-unused-vars
  const { id, updated_at, ...rest } = settings
  return unwrap(supabase.from('shop_settings').upsert({ id: 1, ...rest }))
}
