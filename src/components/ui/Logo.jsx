import { Link } from 'react-router-dom'

export function ScissorsIcon({ className = 'size-7' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <circle cx="9" cy="23" r="4" /><circle cx="23" cy="23" r="4" /><path d="M11.5 20 24 6M20.5 20 8 6" />
    </svg>
  )
}

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2 text-cream">
      <ScissorsIcon />
      <span className="font-display text-2xl tracking-wide">TRIMTRACK</span>
    </Link>
  )
}

/** The large TRIM (white) TRACK (orange, tilted) hero wordmark. */
export function Wordmark({ className = '' }) {
  return (
    <div className={`flex flex-col items-center ${className}`}>
      <ScissorsIcon className="mb-2 size-14 text-cream" />
      <h1 className="font-display text-6xl leading-none sm:text-8xl lg:text-9xl">
        <span className="text-white">TRIM</span>
        <span className="inline-block -rotate-3 text-orange">TRACK</span>
      </h1>
      <div className="mt-4 w-full max-w-2xl border-t-2 border-dashed border-cream/80" />
    </div>
  )
}
