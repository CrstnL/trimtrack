/** Row of filled/outline toggles like "BOY'S MENU / GIRL'S MENU" in Figma. */
export default function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {tabs.map((t) => {
        const active = t.value === value
        return (
          <button key={t.value} role="tab" aria-selected={active} onClick={() => onChange(t.value)}
            className={`clip-corner px-4 py-2 text-xs font-semibold uppercase tracking-wide transition ${active ? 'bg-orange text-ink' : 'bg-raised text-cream ring-1 ring-inset ring-orange/60 hover:text-orange'}`}>
            {t.label}{t.count !== undefined && <span className="ml-1 opacity-70">({t.count})</span>}
          </button>
        )
      })}
    </div>
  )
}
