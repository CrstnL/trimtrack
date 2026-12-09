import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

export const listHairstyleCategories = () =>
  unwrap(supabase.from('hairstyle_categories').select('*').order('name'))
export const saveHairstyleCategory = (c) =>
  c.id
    ? unwrap(supabase.from('hairstyle_categories').update({ name: c.name }).eq('id', c.id))
    : unwrap(supabase.from('hairstyle_categories').insert({ name: c.name }))
export const deleteHairstyleCategory = (id) => unwrap(supabase.from('hairstyle_categories').delete().eq('id', id))

/** Hairstyles with category and linked services (M:N through hairstyle_services). */
export const listHairstyles = ({ search = '', categoryId = '', serviceIds = [], status = '' } = {}) => {
  let q = supabase
    .from('hairstyles')
    .select('*, category:hairstyle_categories(id, name), links:hairstyle_services(service_id)')
    .order('name')
  if (search) q = q.ilike('name', `%${search}%`)
  if (categoryId) q = q.eq('category_id', categoryId)
  if (status) q = q.eq('is_active', status === 'active')
  return unwrap(q).then((rows) =>
    serviceIds.length ? rows.filter((h) => h.links.some((l) => serviceIds.includes(l.service_id))) : rows,
  )
}

export async function saveHairstyle(h, serviceIds = []) {
  const row = { category_id: h.category_id, name: h.name, description: h.description, image_url: h.image_url, is_active: h.is_active }
  const saved = h.id
    ? await unwrap(supabase.from('hairstyles').update(row).eq('id', h.id).select().single())
    : await unwrap(supabase.from('hairstyles').insert(row).select().single())
  await unwrap(supabase.from('hairstyle_services').delete().eq('hairstyle_id', saved.id))
  if (serviceIds.length)
    await unwrap(supabase.from('hairstyle_services').insert(serviceIds.map((service_id) => ({ hairstyle_id: saved.id, service_id }))))
  return saved
}

export const deleteHairstyle = (id) => unwrap(supabase.from('hairstyles').delete().eq('id', id))
