import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, ChevronRight } from 'lucide-react'
import repApi from '../repApi'
import useLoad from '../useLoad'
import { Loading, ErrorBox, PageTitle, StatusPill, inputClass } from '../ui'

export const STATUSES = ['Lead', 'Contacted', 'Proposal', 'Pending', 'Won', 'Lost']
const SHOWN = 200
// "Won – waiting for first case" is long, so it goes under the name.
const waiting = (l) => l.display_status && l.display_status !== l.status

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
      <PageTitle right={<Link to="/rep/leads/new" className="flex items-center gap-1 text-sm font-semibold r-link"><Plus size={16} /> Add</Link>}>
        Leads
      </PageTitle>
      <div className="relative mb-3">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 r-soft" />
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Name, practice, phone, account #" aria-label="Search leads" className={`${inputClass} pl-10`} />
      </div>
      <div className="flex gap-2 overflow-x-auto rep-scroll pb-2 -mx-4 px-4 mb-2">
        {['', ...STATUSES].map((s) => (
          <button
            key={s || 'all'}
            onClick={() => setStatus(s)}
            className={`r-chip ${status === s ? 'on' : ''}`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {loading && <Loading />}
      <ErrorBox error={error} onRetry={reload} />
      {data && (
        <>
          <p className="text-xs r-soft mb-2">{data.length} {data.length === 1 ? 'lead' : 'leads'}{data.length > SHOWN ? ` · showing the first ${SHOWN}, search to find others` : ''}</p>
          {data.length === 0 ? (
            <p className="text-sm r-soft py-6 text-center">No leads here yet.</p>
          ) : (
            <div className="r-card r-list">
              {data.slice(0, SHOWN).map((l) => (
                <Link key={l.id} to={`/rep/leads/${l.id}`} className="flex items-center gap-3 px-4 py-3 r-row">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold r-ink truncate">{l.doctor_name}</p>
                    {l.clinic_name && <p className="text-xs r-soft truncate">{l.clinic_name}</p>}
                    <p className="text-xs mt-1">
                      {l.evident_customer_code
                        ? <span className="r-link">{l.evident_customer_code}</span>
                        : <span className="r-soft">No account number yet</span>}
                    </p>
                    {waiting(l) && <p className="mt-1.5"><StatusPill status={l.status} display={l.display_status} /></p>}
                  </div>
                  {!waiting(l) && <StatusPill status={l.status} display={l.display_status} />}
                  <ChevronRight size={16} className="r-soft flex-shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
