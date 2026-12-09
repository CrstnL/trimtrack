import { Outlet } from 'react-router-dom'
import Navbar from '../components/nav/Navbar'
import Footer from '../components/nav/Footer'
import { Wordmark } from '../components/ui/Logo'
import HeroImage from '../components/ui/HeroImage'

/** Figma "HOME LOGIN" / "CREATE ACCOUNT": hero art on the left, form card on the right. */
export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="bg-grid flex-1">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:py-12">
          <div className="hidden flex-col items-center lg:flex">
            <Wordmark />
            <HeroImage className="-mt-4 max-h-[420px] object-contain" />
          </div>
          <div className="w-full">
            <Outlet />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
