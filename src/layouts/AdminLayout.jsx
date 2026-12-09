import { Outlet } from 'react-router-dom'
import { BarChart3, CalendarDays, ClipboardList, Coins, CreditCard, LayoutDashboard, Scissors, Settings, Sparkles, UserCircle, Users, UserCog } from 'lucide-react'
import Sidebar from '../components/nav/Sidebar'

const links = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/appointments', label: 'Appointments', icon: ClipboardList },
  { to: '/admin/calendar', label: 'Calendar & Schedules', icon: CalendarDays },
  { to: '/admin/services', label: 'Services', icon: Scissors },
  { to: '/admin/hairstyles', label: 'Hairstyles', icon: Sparkles },
  { to: '/admin/employees', label: 'Employees', icon: UserCog },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/commissions', label: 'Commissions', icon: Coins },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/profile', label: 'My Profile', icon: UserCircle },
]

export default function AdminLayout() {
  return (
    <div className="min-h-screen lg:flex">
      <Sidebar links={links} home="/admin" notificationsTo="/admin/notifications" title="Admin" />
      <main className="bg-grid min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  )
}
