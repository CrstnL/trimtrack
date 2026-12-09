import { useState } from 'react'
import { Link } from 'react-router-dom'
import useAsync from '../../hooks/useAsync'
import useDebounce from '../../hooks/useDebounce'
import { listHairstyleCategories, listHairstyles } from '../../services/hairstyles'
import PageHeader from '../../components/ui/PageHeader'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import { Select } from '../../components/ui/Field'
import { PageLoader } from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import Button from '../../components/ui/Button'

/** Public hairstyle gallery with search + category filter (queries run in Supabase). */
export default function HairstyleGallery() {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const q = useDebounce(search)
  const cats = useAsync(listHairstyleCategories)
  const { data, loading } = useAsync(() => listHairstyles({ search: q, categoryId }), [q, categoryId])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Find your look" title="Hairstyle gallery" actions={<Link to="/book"><Button>Book this look</Button></Link>} />
      <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search hairstyles…">
        <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} placeholder="All categories"
          options={(cats.data ?? []).map((c) => ({ value: c.id, label: c.name }))} />
      </SearchFilterBar>
      {loading ? <PageLoader /> : !data?.length ? <EmptyState title="No hairstyles match your search" /> : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {data.map((h) => (
            <figure key={h.id} className="card overflow-hidden">
              <img src={h.image_url} alt={h.name} className="aspect-square w-full object-cover" loading="lazy" />
              <figcaption className="p-4">
                <p className="font-semibold text-cream">{h.name}</p>
                <p className="text-xs uppercase tracking-wide text-orange">{h.category?.name}</p>
                <p className="mt-2 text-sm text-muted">{h.description}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  )
}
