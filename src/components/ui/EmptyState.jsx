import { Scissors } from 'lucide-react'

export default function EmptyState({ title = 'Nothing here yet', message, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-orange/40 px-6 py-12 text-center">
      <Scissors className="text-orange" size={28} />
      <p className="font-semibold text-cream">{title}</p>
      {message && <p className="max-w-sm text-sm text-muted">{message}</p>}
      {action}
    </div>
  )
}
