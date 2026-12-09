import { initials } from '../../utils/format'

/** Stylist photo, or their initials when no photo is uploaded yet. */
export default function StylistAvatar({ stylist, className = 'size-24' }) {
  if (stylist?.photo_url) {
    return <img src={stylist.photo_url} alt={stylist.full_name} className={`${className} rounded-xl object-cover`} />
  }
  return (
    <div className={`${className} grid place-items-center rounded-xl bg-gradient-to-br from-glow to-raised font-display text-3xl text-orange`} aria-hidden="true">
      {initials(stylist?.full_name)}
    </div>
  )
}
