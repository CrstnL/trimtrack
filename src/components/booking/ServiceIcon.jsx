import { Brush, Droplets, Flame, Hand, Scissors, Smile, Sparkles, Wind } from 'lucide-react'

/** Pick an icon for a service name (just decoration). */
export default function ServiceIcon({ name = '', size = 28 }) {
  const n = name.toLowerCase()
  const Icon = n.includes('shave') ? Flame
    : n.includes('beard') ? Smile
    : n.includes('facial') ? Sparkles
    : n.includes('color') ? Brush
    : n.includes('manicure') || n.includes('pedicure') ? Hand
    : n.includes('blow') ? Wind
    : n.includes('treatment') || n.includes('keratin') || n.includes('perm') ? Droplets
    : Scissors
  return <Icon size={size} className="text-orange" aria-hidden="true" />
}
