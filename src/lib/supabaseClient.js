import { createClient } from '@supabase/supabase-js'

// The URL and the PUBLIC anon key come from environment variables (.env.local / Vercel settings).
// The anon key is safe in the browser because Row Level Security protects every table.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.local.')
}

/**
 * Email links (verify email, change email, reset password) come back to the site with
 * details in the URL, e.g. #access_token=...&type=signup or #error_code=otp_expired.
 * Supabase reads and then CLEARS the tokens from the URL, so we copy the details here
 * first, before the client is created. Pages read them through readAuthRedirect().
 */
function captureAuthRedirect() {
  if (typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  new URLSearchParams(window.location.search).forEach((v, k) => { if (!params.has(k)) params.set(k, v) })
  const pick = (k) => params.get(k) || null
  const info = {
    path: window.location.pathname,
    type: pick('type'),                 // signup | email_change | recovery | ...
    hasSession: Boolean(params.get('access_token')),
    error: pick('error'),
    errorCode: pick('error_code'),      // e.g. otp_expired
    errorDescription: pick('error_description'),
    message: pick('message'),           // e.g. first half of a secure email change
  }
  return info.type || info.hasSession || info.error || info.errorCode || info.message ? info : null
}
const authRedirect = captureAuthRedirect()
/** Details of the email link that opened this page (or null), only for the page it landed on. */
export const readAuthRedirect = () => (authRedirect && authRedirect.path === window.location.pathname ? authRedirect : null)

export const supabase = createClient(supabaseUrl ?? 'http://localhost', supabaseAnonKey ?? 'missing-key')
