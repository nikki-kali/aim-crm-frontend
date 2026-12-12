import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, ChevronRight } from 'lucide-react'
import repApi from '../repApi'
import useLoad from '../useLoad'
import { Loading, ErrorBox, PageTitle, StatusPill, inputClass } from '../ui'

export const STATUSES = ['Lead', 'Contacted', 'Proposal', 'Pending', 'Won', 'Lost']
const SHOWN = 200

export default function Leads() {
  const [status, setStatus] = useState('')
  const [typed, setTyped] = useState('')
  const [search, setSearch] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setSearch(typed.trim()), 300)
    return () => clearTimeout(t)
  }, [typed])
  const { data, error, loading, reload } = useLoad(() => repApi.leads({ status, search }), [status, search])

  return (
    <div>
      <PageTitle right={<Link to="/rep/leads/new" className="flex items-center gap-1 text-sm font-semibold text-[#207290]"><Plus size={16} /> Add</Link>}>
        Leads
      </PageTitle>
      <div className="relative mb-3">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search name, practice, phone, account #" className={`${inputClass} pl-10`} />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 mb-2">
        {['', ...STATUSES].map((s) => (
          <button
            key={s || 'all'}
            onClick={() => setStatus(s)}
            className={`flex-shrink-0 rounded-full px-3 py-1.5 text-sm font-medium border ${status === s ? 'bg-[#207290] text-white border-[#207290]' : 'bg-white text-slate-600 border-slate-200'}`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {loading && <Loading />}
      <ErrorBox error={error} onRetry={reload} />
      {data && (
        <>
          <p className="text-xs text-slate-500 mb-2">{data.length} {data.length === 1 ? 'lead' : 'leads'}{data.length > SHOWN ? ` · showing the first ${SHOWN}, search to find others` : ''}</p>
          {data.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No leads here yet.</p>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
              {data.slice(0, SHOWN).map((l) => (
                <Link key={l.id} to={`/rep/leads/${l.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-slate-50">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{l.doctor_name}</p>
                    {l.clinic_name && <p className="text-xs text-slate-500 truncate">{l.clinic_name}</p>}
                    <p className="text-xs mt-1">
                      {l.evident_customer_code
                        ? <span className="font-mono text-[#207290]">{l.evident_customer_code}</span>
                        : <span className="text-slate-400">No account number yet</span>}
                    </p>
                  </div>
                  <StatusPill status={l.status} display={l.display_status} />
                  <ChevronRight size={16} className="text-slate-400 flex-shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
