import { PageLoader } from './Spinner'
import EmptyState from './EmptyState'

/**
 * Table on desktop, stacked cards on mobile (no horizontal overflow at 375px).
 * columns: [{ key, label, render?(row) }]
 */
export default function DataTable({ columns, rows, loading, empty = 'No records found', rowKey = 'id' }) {
  if (loading) return <PageLoader />
  if (!rows?.length) return <EmptyState title={empty} />
  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-orange/40 md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-raised text-xs uppercase tracking-wide text-muted">
            <tr>{columns.map((c) => <th key={c.key} className="px-4 py-3 font-semibold">{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[rowKey]} className="border-t border-orange/15 bg-card hover:bg-raised/60">
                {columns.map((c) => <td key={c.key} className="px-4 py-3 align-middle">{c.render ? c.render(r) : r[c.key]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden">
        {rows.map((r) => (
          <div key={r[rowKey]} className="card space-y-2 p-4 text-sm">
            {columns.map((c) => (
              <div key={c.key} className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-xs uppercase tracking-wide text-muted">{c.label}</span>
                <span className="min-w-0 text-right break-words">{c.render ? c.render(r) : r[c.key]}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  )
}
