import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatPeso } from '../../utils/format'

const ORANGE = '#aec8d9'
const GRID = 'rgba(174,200,217,0.12)'
const AXIS = { fill: '#a3b8c8', fontSize: 11 }
const tooltipStyle = { background: '#2b465b', border: '1px solid #aec8d9', borderRadius: 8, color: '#eef4f8' }

export const STATUS_COLORS = {
  pending: '#fbbf24', confirmed: '#38bdf8', in_progress: '#c084fc', completed: '#22c55e', cancelled: '#71717a', rejected: '#ef4444',
}

export function ChartCard({ title, children, action }) {
  return (
    <section className="card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-orange">{title}</h2>
        {action}
      </div>
      <div className="h-64">{children}</div>
    </section>
  )
}

const Empty = () => <div className="grid h-full place-items-center text-sm text-muted">No data for this period</div>

export function AppointmentsLine({ data }) {
  if (!data?.some((d) => d.count)) return <Empty />
  return (
    <ResponsiveContainer>
      <LineChart data={data} margin={{ left: -20, right: 8 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} />
        <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Line type="monotone" dataKey="count" name="Appointments" stroke={ORANGE} strokeWidth={2} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function RevenueBar({ data }) {
  if (!data?.some((d) => d.revenue)) return <Empty />
  return (
    <ResponsiveContainer>
      <BarChart data={data} margin={{ left: 0, right: 8 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `₱${v >= 1000 ? `${v / 1000}k` : v}`} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatPeso(v)} cursor={{ fill: 'rgba(174,200,217,0.08)' }} />
        <Bar dataKey="revenue" name="Revenue" fill={ORANGE} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function StatusDoughnut({ data }) {
  if (!data?.length) return <Empty />
  return (
    <ResponsiveContainer>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2}>
          {data.map((d) => <Cell key={d.key} fill={STATUS_COLORS[d.key]} stroke="#2b465b" />)}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12, color: '#eef4f8' }} />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function PopularServicesBar({ data }) {
  if (!data?.length) return <Empty />
  return (
    <ResponsiveContainer>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 16 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={AXIS} tickLine={false} />
        <YAxis type="category" dataKey="name" width={110} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(174,200,217,0.08)' }} />
        <Bar dataKey="count" name="Bookings" fill={ORANGE} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
