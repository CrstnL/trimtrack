import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Logo from '../ui/Logo'
import LogoutButton from './LogoutButton'
import NotificationBell from './NotificationBell'
import { useAuth } from '../../context/AuthContext'
import { initials } from '../../utils/format'

/** Left sidebar for the Admin and Employee areas (drawer on mobile). */
export default function Sidebar({ links, home, notificationsTo, title }) {
  const { profile } = useAuth()
  const [open, setOpen] = useState(false)

  const nav = (
    <nav className="flex flex-col gap-1">
      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
          className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${isActive ? 'bg-orange text-ink font-semibold' : 'text-cream hover:bg-raised hover:text-orange'}`}>
          <Icon size={18} /> {label}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <>
      {/* mobile top bar */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-orange/30 bg-ink px-4 lg:hidden">
        <Logo to={home} />
        <div className="flex items-center gap-4">
          <NotificationBell to={notificationsTo} />
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="text-cream"><Menu /></button>
        </div>
      </div>
      {open && <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-orange/30 bg-ink p-4 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center justify-between">
          <Logo to={home} />
          <button onClick={() => setOpen(false)} className="text-cream lg:hidden" aria-label="Close menu"><X /></button>
        </div>
        <p className="mb-2 px-3 text-xs uppercase tracking-widest text-muted">{title}</p>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <div className="mt-4 space-y-3 border-t border-orange/20 pt-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-orange/20 text-sm font-bold text-orange">{initials(profile?.full_name)}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{profile?.full_name}</p>
              <p className="truncate text-xs text-muted">{profile?.email}</p>
            </div>
            <span className="hidden lg:block"><NotificationBell to={notificationsTo} /></span>
          </div>
          <LogoutButton className="w-full" />
        </div>
      </aside>
    </>
  )
}
