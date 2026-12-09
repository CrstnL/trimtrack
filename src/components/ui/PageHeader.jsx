/** Big Anton page title, like "YOUR DASHBOARD" and "BOOK AN APPOINTMENT" in Figma. */
export default function PageHeader({ eyebrow, title, subtitle, actions, center = false }) {
  return (
    <div className={`mb-6 flex flex-col gap-3 ${center ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'}`}>
      <div>
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-muted">{eyebrow}</p>}
        <h1 className="font-display text-4xl uppercase tracking-wide text-orange sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
