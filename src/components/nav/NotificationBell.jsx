import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { countUnread } from '../../services/people'

/** Bell with the number of unread notifications (refreshes on every page change). */
export default function NotificationBell({ to }) {
  const { user } = useAuth()
  const location = useLocation()
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!user) return
    countUnread(user.id).then((r) => setCount(r.count ?? 0)).catch(() => setCount(0))
  }, [user, location.pathname])

  return (
    <Link to={to} className="relative text-cream hover:text-orange" aria-label={`Notifications (${count} unread)`}>
      <Bell size={20} />
      {count > 0 && (
        <span className="absolute -right-2 -top-2 grid min-w-5 place-items-center rounded-full bg-orange px-1 text-[10px] font-bold text-ink">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}
