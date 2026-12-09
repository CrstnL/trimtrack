import { supabase } from '../lib/supabaseClient'

/**
 * Email verification helpers. Supabase Auth sends the emails and decides when an
 * address is verified; the app never marks anyone as verified itself.
 * Every link in those emails comes back to /auth/callback (or /reset-password).
 * Each helper returns Supabase's { data, error } so pages can read error.code.
 */
export const authCallbackUrl = () => `${window.location.origin}/auth/callback`
export const resetPasswordUrl = () => `${window.location.origin}/reset-password`

/** Send the "confirm your email" message again (for accounts not verified yet). */
export const resendVerification = (email) =>
  supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: authCallbackUrl() } })

/** Logged-in user changes email: Supabase emails a confirmation link; the change applies only after it is clicked. */
export const requestEmailChange = (newEmail) =>
  supabase.auth.updateUser({ email: newEmail }, { emailRedirectTo: authCallbackUrl() })

export const sendPasswordReset = (email) =>
  supabase.auth.resetPasswordForEmail(email, { redirectTo: resetPasswordUrl() })

/** Turn Supabase rate-limit / link errors into plain sentences. */
export function friendlyAuthError(error) {
  const msg = error?.message ?? String(error ?? '')
  const code = error?.code
  const wait = msg.match(/after (\d+) seconds?/)
  if (wait) return `Please wait ${wait[1]} seconds before requesting another email.`
  if (code === 'over_email_send_rate_limit' || /rate limit/i.test(msg)) return 'Too many emails were sent. Please try again in a few minutes.'
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(msg)) return 'Your email address is not verified yet. Check your inbox for the verification link, or send a new one below.'
  if (code === 'email_exists' || /already (been )?registered/i.test(msg)) return 'That email address is already used by another account.'
  return msg
}

/** Seconds left on a resend button; keeps people from hitting Supabase's 60-second limit. */
export const RESEND_COOLDOWN = 60
