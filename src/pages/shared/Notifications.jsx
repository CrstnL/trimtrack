import toast from 'react-hot-toast'
import { Trash2 } from 'lucide-react'
import useAsync from '../../hooks/useAsync'
import { deleteNotification, listNotifications, markRead } from '../../services/people'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { PageLoader } from '../../components/ui/Spinner'
import { formatDateTime } from '../../utils/format'

/** In-app notifications (rows are written by database triggers). */
export default function Notifications({ wrap = true }) {
  const { user } = useAuth()
  const { data, loading, reload } = useAsync(() => listNotifications(user.id), [user.id])
  const unread = (data ?? []).filter((n) => !n.is_read)

  const markAll = async () => { try { await markRead(unread.map((n) => n.id)); reload() } catch (e) { toast.error(e.message) } }
  const remove = async (id) => { try { await deleteNotification(id); reload() } catch (e) { toast.error(e.message) } }

  return (
    <div className={wrap ? 'mx-auto max-w-3xl px-4 py-10 sm:px-6' : ''}>
      <PageHeader title="Notifications" subtitle={`${unread.length} unread`}
        actions={unread.length > 0 && <Button size="sm" variant="outline" onClick={markAll}>Mark all as read</Button>} />
      {loading ? <PageLoader /> : !data.length ? <EmptyState title="No notifications yet" /> : (
        <ul className="space-y-2">
          {data.map((n) => (
            <li key={n.id} className={`card flex items-start gap-3 p-4 ${n.is_read ? 'opacity-70' : 'border-orange'}`}>
              {!n.is_read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-orange" aria-label="Unread" />}
              <div className="min-w-0 flex-1">
                <p className="text-sm">{n.message}</p>
                <p className="mt-1 text-xs text-muted">{formatDateTime(n.created_at)}</p>
              </div>
              {!n.is_read && <button onClick={() => markRead([n.id]).then(reload)} className="text-xs text-orange hover:underline">Mark read</button>}
              <button onClick={() => remove(n.id)} aria-label="Delete notification" className="text-muted hover:text-red-400"><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
