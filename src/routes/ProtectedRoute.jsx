import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PageLoader } from '../components/ui/Spinner'

/**
 * Wrap routes that need a logged-in user with a specific role.
 * <Route element={<ProtectedRoute roles={['admin']} />}> ...admin pages... </Route>
 * NOTE: this only hides pages. The real security is Row Level Security in the database.
 */
export default function ProtectedRoute({ roles }) {
  const { session, profile, loading, emailVerified } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader label="Checking your account…" />
  if (!session || !profile) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(profile.role)) return <Navigate to="/unauthorized" replace />
  // Customers must verify their email first (staff accounts are verified when the admin creates them)
  if (profile.role === 'customer' && !emailVerified) return <Navigate to="/verify-email" replace state={{ email: session.user.email }} />
  return <Outlet />
}
