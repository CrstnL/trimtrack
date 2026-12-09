import { useState } from 'react'

/**
 * The barber photo from the Figma design. Export it from Figma as
 * public/hero-barber.png. If the file is missing, nothing broken is shown.
 */
export default function HeroImage({ className = '' }) {
  const [ok, setOk] = useState(true)
  if (!ok) return null
  return <img src="/hero-barber.png" alt="Barber in a fedora holding a straight razor" className={className} onError={() => setOk(false)} />
}
