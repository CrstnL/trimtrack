import { useState } from 'react'
import useAsync from '../../hooks/useAsync'
import useDebounce from '../../hooks/useDebounce'
import { listAppointments } from '../../services/appointments'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/ui/PageHeader'
import SearchFilterBar from '../../components/ui/SearchFilterBar'
import { Input, Select } from '../../components/ui/Field'
import { PageLoader } from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import BookingCard from '../../components/booking/BookingCard'
import { APPOINTMENT_STATUSES, STATUS_LABELS } from '../../constants/statuses'

/** Booking history with keyword search + status and date-range filters (all run in Supabase). */
export default function History() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const q = useDebounce(search)
  const { data, loading, error } = useAsync(
    () => listAppointments({ customerId: user.id, search: q, status, from, to }), [user.id, q, status, from, to])

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader title="Booking history" subtitle="Every appointment you have made." />
      <SearchFilterBar search={search} onSearch={setSearch} placeholder="Search service or stylist…">
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All"
          options={APPOINTMENT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </SearchFilterBar>
      {loading ? <PageLoader /> : error ? <p className="text-red-400">{error}</p> : data.length ? (
        <div className="space-y-4">{data.map((a) => <BookingCard key={a.id} a={a} detailsTo={`/customer/bookings/${a.id}`} />)}</div>
      ) : <EmptyState title="No bookings found" message="Try changing the filters." />}
    </div>
  )
}
