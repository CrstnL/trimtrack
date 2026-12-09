import { format, startOfMonth, subDays } from 'date-fns'
import { Input, Select } from './Field'

const today = () => format(new Date(), 'yyyy-MM-dd')
export const PRESETS = {
  '7d': () => ({ from: format(subDays(new Date(), 6), 'yyyy-MM-dd'), to: today() }),
  '30d': () => ({ from: format(subDays(new Date(), 29), 'yyyy-MM-dd'), to: today() }),
  month: () => ({ from: format(startOfMonth(new Date()), 'yyyy-MM-dd'), to: today() }),
  '365d': () => ({ from: format(subDays(new Date(), 364), 'yyyy-MM-dd'), to: today() }),
}

/** Day/week/month/custom date range used by the dashboard and reports. */
export default function DateRangeFilter({ value, onChange }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Select label="Period" value={value.preset} onChange={(e) => {
        const preset = e.target.value
        onChange(preset === 'custom' ? { ...value, preset } : { preset, ...PRESETS[preset]() })
      }} options={[
        { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' },
        { value: 'month', label: 'This month' }, { value: '365d', label: 'Last 12 months' }, { value: 'custom', label: 'Custom range' },
      ]} />
      {value.preset === 'custom' && (
        <>
          <Input label="From" type="date" value={value.from} max={value.to} onChange={(e) => onChange({ ...value, from: e.target.value })} />
          <Input label="To" type="date" value={value.to} min={value.from} onChange={(e) => onChange({ ...value, to: e.target.value })} />
        </>
      )}
    </div>
  )
}
