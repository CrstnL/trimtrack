import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Logo from '../ui/Logo'
import Button from '../ui/Button'
import LogoutButton from './LogoutButton'
import NotificationBell from './NotificationBell'
import { useAuth } from '../../context/AuthContext'
import { HOME_BY_ROLE } from '../../constants/roles'

const sectionLinks = [
  { href: '/#home', label: 'Home' },
  { href: '/#services', label: 'Services' },
  { href: '/#stylists', label: 'Stylist' },
  { href: '/#contacts', label: 'Contacts' },
]

/** Top navigation from the Figma design. Collapses into a menu on mobile. */
export default function Navbar() {
  const { profile } = useAuth()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const isCustomer = profile?.role === 'customer'

  const right = profile ? (
    <>
      {isCustomer ? (
        <>
          <NavLink to="/customer" end onClick={close} className={({ isActive }) => `text-sm ${isActive ? 'text-orange underline underline-offset-4' : 'text-cream hover:text-orange'}`}>Dashboard</NavLink>
          <NavLink to="/book" onClick={close} className={({ isActive }) => `text-sm ${isActive ? 'text-orange underline underline-offset-4' : 'text-cream hover:text-orange'}`}>Book</NavLink>
          <NavLink to="/customer/profile" onClick={close} className={({ isActive }) => `text-sm ${isActive ? 'text-orange underline underline-offset-4' : 'text-cream hover:text-orange'}`}>My Profile</NavLink>
          <NotificationBell to="/customer/notifications" />
        </>
      ) : (
        <Link to={HOME_BY_ROLE[profile.role]} onClick={close} className="text-sm text-cream hover:text-orange">My dashboard</Link>
      )}
      <LogoutButton />
    </>
  ) : (
    <>
      <Link to="/login" onClick={close}><Button variant="outline" size="sm">Log in</Button></Link>
      <Link to="/register" onClick={close}><Button size="sm">Register</Button></Link>
    </>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-orange/30 bg-ink/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <div className="hidden items-center gap-8 lg:flex">
          {sectionLinks.map((l) => (
            <a key={l.href} href={l.href} className="text-sm text-cream hover:text-orange">{l.label}</a>
          ))}
        </div>
        <div className="hidden items-center gap-5 lg:flex">{right}</div>
        <button className="text-cream lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Open menu" aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </button>
      </nav>
      {open && (
        <div className="space-y-4 border-t border-orange/30 bg-ink px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3">
            {sectionLinks.map((l) => (
              <a key={l.href} href={l.href} onClick={close} className="text-cream hover:text-orange">{l.label}</a>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4 border-t border-orange/20 pt-4">{right}</div>
        </div>
      )}
    </header>
  )
}
