import { useState } from 'react'
import repApi from '../repApi'
import useLoad from '../useLoad'
import DateRangePicker, { presetRange } from '../DateRangePicker'
import { Card, Loading, ErrorBox, PageTitle, money } from '../ui'

function Total({ label, side }) {
  return (
    <Card>
      <p className="r-label">{label}</p>
      <p className="mt-1 r-num">{money(side.total)}</p>
      <p className="text-xs r-soft">{side.source === 'evident' ? "Evident's month-to-date" : 'CRM records'}</p>
    </Card>
  )
}

export default function Sales() {
  const [range, setRange] = useState(presetRange('thisMonth'))
  const { data, error, loading, reload } = useLoad(() => repApi.sales(range.from, range.to), [range.from, range.to])
  const names = data ? [...new Set([...data.booked.byDoctor, ...data.billed.byDoctor].map((d) => d.doctor_name))] : []
  const amt = (list, n) => (list.find((d) => d.doctor_name === n) || {}).amount || 0
  const rows = data ? names.map((n) => ({ n, booked: amt(data.booked.byDoctor, n), billed: amt(data.billed.byDoctor, n) })).sort((a, b) => b.billed - a.billed || b.booked - a.booked) : []

  return (
    <div className="space-y-4">
      <PageTitle>Sales</PageTitle>
      <DateRangePicker value={range} onChange={setRange} />
      {loading && <Loading />}
      <ErrorBox error={error} onRetry={reload} />
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Total label="Booked" side={data.booked} />
            <Total label="Billed" side={data.billed} />
          </div>
          {data.note && <p className="text-xs r-soft">{data.note}</p>}
          <Card>
            <div className="flex r-label pb-2">
              <span className="flex-1">Doctor</span><span className="w-20 text-right">Booked</span><span className="w-20 text-right">Billed</span>
            </div>
            {rows.length === 0 && <p className="text-sm r-soft">No sales in these dates.</p>}
            <div className="r-list">
              {rows.map((r) => (
                <div key={r.n} className="flex items-center py-2 text-sm">
                  <span className="flex-1 min-w-0 truncate r-ink">{r.n}</span>
                  <span className="w-20 text-right r-soft">{money(r.booked)}</span>
                  <span className="w-20 text-right font-semibold r-ink">{money(r.billed)}</span>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
