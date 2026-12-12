// Date range presets for the sales rep app, in New York dates (YYYY-MM-DD).
export const nyToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })

const pad = (n) => String(n).padStart(2, '0')
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate() // m is 1-12

export function presetRange(preset, today = nyToday()) {
  const [y, m] = today.split('-').map(Number)
  switch (preset) {
    case 'lastMonth': {
      const py = m === 1 ? y - 1 : y
      const pm = m === 1 ? 12 : m - 1
      return { preset, from: `${py}-${pad(pm)}-01`, to: `${py}-${pad(pm)}-${pad(lastDay(py, pm))}` }
    }
    case 'thisQuarter': {
      const qm = Math.floor((m - 1) / 3) * 3 + 1
      return { preset, from: `${y}-${pad(qm)}-01`, to: today }
    }
    case 'thisYear':
      return { preset, from: `${y}-01-01`, to: today }
    default:
      return { preset: 'thisMonth', from: `${y}-${pad(m)}-01`, to: today }
  }
}

const PRESETS = [
  ['thisMonth', 'This month'],
  ['lastMonth', 'Last month'],
  ['thisQuarter', 'This quarter'],
  ['thisYear', 'This year'],
  ['custom', 'Custom'],
]

export default function DateRangePicker({ value, onChange }) {
  const input = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm'
  return (
    <div className="space-y-2">
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        {PRESETS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key === 'custom' ? { ...value, preset: 'custom' } : presetRange(key))}
            className={`flex-shrink-0 rounded-full px-3 py-1.5 text-sm font-medium border ${value.preset === key ? 'bg-[#207290] text-white border-[#207290]' : 'bg-white text-slate-600 border-slate-200'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {value.preset === 'custom' && (
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-slate-500">From
            <input type="date" value={value.from} max={value.to} onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value })} className={input} />
          </label>
          <label className="text-xs text-slate-500">To
            <input type="date" value={value.to} min={value.from} onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })} className={input} />
          </label>
        </div>
      )}
      {value.preset !== 'custom' && <p className="text-xs text-slate-500">{value.from} to {value.to}</p>}
    </div>
  )
}
