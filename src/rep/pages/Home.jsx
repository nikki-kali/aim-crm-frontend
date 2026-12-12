import { Link } from 'react-router-dom'
import { Plus, ChevronRight } from 'lucide-react'
import repApi from '../repApi'
import useLoad from '../useLoad'
import { Card, Loading, ErrorBox, ProgressBar, money } from '../ui'

export default function Home() {
  const { data, error, loading, reload } = useLoad(() => repApi.home())
  const month = data ? new Date(`${data.today}T12:00:00`).toLocaleString('en-US', { month: 'long' }) : ''
  const sales = data?.progress?.salesGoal
  const doctors = data?.progress?.doctorsGoal

  return (
    <div className="space-y-4">
      <Link
        to="/rep/leads/new"
        className="flex items-center justify-center gap-2 w-full rounded-2xl bg-[#06babe] text-white text-lg font-semibold py-4 active:scale-[0.99]"
      >
        <Plus size={22} /> Add a lead
      </Link>

      {loading && <Loading />}
      <ErrorBox error={error} onRetry={reload} />

      {data && (
        <>
          {data.salesTracked && (
            <Card>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{month} sales (billed)</p>
              {sales ? (
                <>
                  <p className="mt-1 text-2xl font-bold text-slate-800">
                    {money(sales.current_value)} <span className="text-sm font-medium text-slate-500">of {money(sales.target)}</span>
                  </p>
                  <div className="mt-2"><ProgressBar pct={sales.progress_pct} /></div>
                </>
              ) : (
                <>
                  <p className="mt-1 text-2xl font-bold text-slate-800">—</p>
                  <p className="text-xs text-slate-500">Waiting for Evident's month-to-date report.</p>
                </>
              )}
            </Card>
          )}

          <Card>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">New doctors in {month}</p>
            {doctors ? (
              <>
                <p className="mt-1 text-2xl font-bold text-slate-800">
                  {doctors.current_value} <span className="text-sm font-medium text-slate-500">of {doctors.target}</span>
                </p>
                <div className="mt-2"><ProgressBar pct={doctors.progress_pct} /></div>
              </>
            ) : (
              <p className="mt-1 text-2xl font-bold text-slate-800">—</p>
            )}
          </Card>

          <div>
            <h2 className="text-sm font-bold text-slate-700 mb-2">Needs you today</h2>
            {data.needsYou.length === 0 ? (
              <Card><p className="text-sm text-slate-500">Nothing waiting on you. Nice.</p></Card>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
                {data.needsYou.map((item, i) => (
                  <Link
                    key={i}
                    to={item.leadId ? `/rep/leads/${item.leadId}` : `/rep/doctors/${item.clientId}`}
                    className="flex items-center gap-3 px-4 py-3 active:bg-slate-50"
                  >
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${item.kind === 'shipped' ? 'bg-emerald-500' : item.kind === 'waiting-first-case' ? 'bg-amber-500' : 'bg-[#06babe]'}`} />
                    <span className="flex-1 text-sm text-slate-700">{item.text}</span>
                    <ChevronRight size={16} className="text-slate-400" />
                  </Link>
                ))}
              </div>
            )}
            {data.followUpsTotal > data.needsYou.filter((i) => i.kind === 'follow-up').length && (
              <p className="text-xs text-slate-500 mt-2">
                {data.followUpsTotal} leads in all need a follow-up. <Link to="/rep/leads" className="text-[#207290] font-semibold">See Leads</Link>
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
