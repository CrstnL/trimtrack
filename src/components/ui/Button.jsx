import Spinner from './Spinner'

/**
 * Figma button with the clipped bottom-right corner.
 * variant: "primary" (filled orange) | "outline" (orange border) | "ghost" | "danger"
 * The outline look is made with two clipped layers: an orange outer layer and a dark inner layer.
 */
export default function Button({
  children, variant = 'primary', size = 'md', loading = false, className = '', type = 'button', disabled, ...props
}) {
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-5 py-2.5 text-sm', lg: 'px-7 py-3 text-base' }
  const base = `clip-corner inline-flex items-center justify-center gap-2 font-semibold uppercase tracking-wide
    transition disabled:cursor-not-allowed disabled:opacity-50 ${sizes[size]}`

  if (variant === 'outline' || variant === 'danger') {
    const color = variant === 'danger' ? 'bg-red-500' : 'bg-orange'
    const text = variant === 'danger' ? 'text-red-400 hover:bg-red-500/15' : 'text-orange hover:bg-orange/15'
    return (
      <button type={type} disabled={disabled || loading} className={`clip-corner inline-flex p-[1.5px] ${color} disabled:opacity-50 ${className}`} {...props}>
        <span className={`${base} w-full bg-ink ${text}`}>
          {loading && <Spinner size={14} />}
          {children}
        </span>
      </button>
    )
  }

  const look = variant === 'ghost'
    ? 'text-cream hover:text-orange normal-case'
    : 'bg-orange text-ink hover:brightness-110'

  return (
    <button type={type} disabled={disabled || loading} className={`${base} ${look} ${className}`} {...props}>
      {loading && <Spinner size={14} />}
      {children}
    </button>
  )
}
