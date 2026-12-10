import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

/** Hair colors a customer can pick when booking a coloring service. RLS hides inactive ones from non-admins. */
export const listHairColors = () =>
  unwrap(supabase.from('hair_colors').select('*').order('sort_order').order('name'))

export const saveHairColor = (c) => {
  const row = { name: c.name.trim(), hex_code: c.hex_code.toUpperCase(), is_active: c.is_active ?? true, sort_order: c.sort_order ?? 0 }
  return c.id
    ? unwrap(supabase.from('hair_colors').update(row).eq('id', c.id))
    : unwrap(supabase.from('hair_colors').insert(row))
}

export const deleteHairColor = (id) => unwrap(supabase.from('hair_colors').delete().eq('id', id))
