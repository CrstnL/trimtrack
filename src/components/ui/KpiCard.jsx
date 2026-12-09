export default function KpiCard({ label, value, icon: Icon, hint }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      {Icon && <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-orange/15 text-orange"><Icon size={22} /></span>}
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
        <p className="truncate font-display text-3xl tracking-wide text-cream">{value}</p>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
    </div>
  )
}
