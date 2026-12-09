import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { authCallbackUrl } from '../services/authEmail'

/**
 * AuthContext keeps the logged-in user available to every page.
 *  - session: Supabase session (null when logged out)
 *  - profile: the matching row from public.profiles (has the ROLE)
 *  - loading: true until we know whether someone is logged in
 */
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  // Load the profile row of the logged-in user
  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null)
      return null
    }
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
    if (error) {
      console.error('Could not load profile', error.message)
      setProfile(null)
      return null
    }
    // Deactivated accounts are signed out immediately
    if (!data.is_active) {
      await supabase.auth.signOut()
      setProfile(null)
      return { ...data, deactivated: true }
    }
    setProfile(data)
    return data
  }, [])

  useEffect(() => {
    // 1) read the current session once when the app starts
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await loadProfile(data.session?.user?.id)
      setLoading(false)
    })
    // 2) keep listening for login / logout / token refresh
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      // run outside the callback to avoid a Supabase deadlock warning
      setTimeout(async () => {
        await loadProfile(newSession?.user?.id)
        setLoading(false)
      }, 0)
    })
    return () => listener.subscription.unsubscribe()
  }, [loadProfile])

  const signUp = ({ email, password, full_name, contact_number, sex }) =>
    supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name, contact_number, sex }, // read by the handle_new_user trigger
        emailRedirectTo: authCallbackUrl(), // the link in the verification email opens /auth/callback
      },
    })

  const signIn = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error }
    // Supabase already refuses unverified emails ("Email not confirmed"); this is a second check.
    if (!data.user.email_confirmed_at) {
      await supabase.auth.signOut()
      return { error: { code: 'email_not_confirmed', message: 'Email not confirmed' } }
    }
    const prof = await loadProfile(data.user.id)
    if (prof?.deactivated) return { error: { message: 'This account has been deactivated. Please contact the shop.' } }
    return { profile: prof }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setProfile(null)
  }

  const value = {
    session,
    user: session?.user ?? null,
    emailVerified: Boolean(session?.user?.email_confirmed_at),
    profile,
    role: profile?.role ?? null,
    loading,
    signUp,
    signIn,
    signOut,
    refreshProfile: () => loadProfile(session?.user?.id),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
