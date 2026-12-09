import { Outlet } from 'react-router-dom'
import Navbar from '../components/nav/Navbar'
import Footer from '../components/nav/Footer'

/** Public pages + customer pages share the Figma top navigation and footer. */
export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="bg-grid flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
