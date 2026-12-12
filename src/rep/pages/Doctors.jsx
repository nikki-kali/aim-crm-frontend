import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ChevronRight } from 'lucide-react'
import repApi from '../repApi'
import useLoad from '../useLoad'
import { Loading, ErrorBox, PageTitle, inputClass } from '../ui'

export default function Doctors() {
  const { data, error, loading, reload } = useLoad(() => repApi.doctors())
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const list = (data || []).filter((d) => !needle || [d.doctor_name, d.clinic_name, d.evident_customer_code].some((v) => (v || '').toLowerCase().includes(needle)))

  return (
    <div>
      <PageTitle>Doctors</PageTitle>
      <div className="relative mb-3">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search doctors" className={`${inputClass} pl-10`} />
      </div>
      {loading && <Loading />}
      <ErrorBox error={error} onRetry={reload} />
      {data && (list.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">{data.length === 0 ? 'No doctors yet. They appear here once their first case books in Evident.' : 'No match.'}</p>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {list.map((d) => (
            <Link key={d.id} to={`/rep/doctors/${d.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-slate-50">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">{d.doctor_name}</p>
                <p className="text-xs text-slate-500 truncate">{[d.clinic_name, d.evident_customer_code].filter(Boolean).join(' · ')}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {d.open_cases} open {d.open_cases === 1 ? 'case' : 'cases'}{d.last_booked_on ? ` · last booked ${d.last_booked_on}` : ''}
                </p>
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </Link>
          ))}
        </div>
      ))}
    </div>
  )
}
