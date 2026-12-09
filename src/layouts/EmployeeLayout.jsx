import { Outlet } from 'react-router-dom'
import { CalendarClock, ClipboardList, Coins, LayoutDashboard, UserCircle } from 'lucide-react'
import Sidebar from '../components/nav/Sidebar'

const links = [
  { to: '/employee', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/employee/appointments', label: 'My Appointments', icon: ClipboardList },
  { to: '/employee/schedule', label: 'My Schedule', icon: CalendarClock },
  { to: '/employee/commission', label: 'My Commission', icon: Coins },
  { to: '/employee/profile', label: 'My Profile', icon: UserCircle },
]

export default function EmployeeLayout() {
  return (
    <div className="min-h-screen lg:flex">
      <Sidebar links={links} home="/employee" notificationsTo="/employee/notifications" title="Barber / Stylist" />
      <main className="bg-grid min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  )
}
