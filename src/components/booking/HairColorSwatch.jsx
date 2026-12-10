/** Small round color sample with the color's name. */
export default function HairColorSwatch({ name, hex, className = '' }) {
  if (!name) return null
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="inline-block size-4 shrink-0 rounded-full border border-cream/50" style={{ backgroundColor: hex }} aria-hidden="true" />
      {name}
    </span>
  )
}
