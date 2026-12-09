import { supabase } from '../lib/supabaseClient'
import { unwrap } from './unwrap'

const MAX_MB = 5

function checkFile(file) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file')
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`Image must be smaller than ${MAX_MB} MB`)
}

const safeName = (file) => `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`

/** Upload to a PUBLIC bucket (hairstyles, avatars) and return its public URL. */
export async function uploadPublicImage(bucket, folder, file) {
  checkFile(file)
  const path = `${folder}/${safeName(file)}`
  await unwrap(supabase.storage.from(bucket).upload(path, file, { upsert: false }))
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

/** Upload a customer's haircut reference to the PRIVATE bucket. Returns the storage path. */
export async function uploadReference(userId, file) {
  checkFile(file)
  const path = `${userId}/${safeName(file)}`
  await unwrap(supabase.storage.from('references').upload(path, file))
  return path
}

/** Private files need a short-lived signed URL to be displayed. */
export async function referenceUrl(path) {
  if (!path) return null
  const { data, error } = await supabase.storage.from('references').createSignedUrl(path, 60 * 60)
  return error ? null : data.signedUrl
}
