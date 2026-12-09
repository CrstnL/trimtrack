import { Search } from 'lucide-react'

/** Keyword search box + any filter controls passed as children. */
export default function SearchFilterBar({ search, onSearch, placeholder = 'Search…', children }) {
  return (
    <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end">
      {onSearch && (
        <label className="relative block flex-1">
          <span className="sr-only">Search</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-9" value={search} onChange={(e) => onSearch(e.target.value)} placeholder={placeholder} />
        </label>
      )}
      {children && <div className="flex flex-wrap gap-3 [&>*]:min-w-36">{children}</div>}
    </div>
  )
}
