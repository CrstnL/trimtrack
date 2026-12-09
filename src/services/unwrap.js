/** Supabase returns { data, error }. unwrap() returns data or throws a readable error. */
export async function unwrap(promise) {
  const { data, error, count } = await promise
  if (error) throw new Error(friendlyError(error))
  return count !== undefined && count !== null ? { data, count } : data
}

/** Turn database errors into messages a user understands. */
export function friendlyError(error) {
  const msg = error?.message ?? String(error)
  if (error?.code === '23503') return 'This record is used by other records (e.g. bookings). Deactivate it instead of deleting.'
  if (error?.code === '23505') return 'A record with the same name already exists.'
  if (error?.code === '23514') return 'Some values are not allowed. Please check the form.'
  if (error?.code === '42501') return 'You do not have permission to do that.'
  return msg
}
