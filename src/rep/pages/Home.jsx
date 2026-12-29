import { Link } from 'react-router-dom'
import { Plus, ChevronRight } from 'lucide-react'
import repApi from '../repApi'
import useLoad from '../useLoad'
import { useAuth } from '../../hooks/useAuth'
import { Card, Loading, ErrorBox, ProgressBar, money } from '../ui'

// "Good morning, William" with today's date and what is waiting.
function Hello({ data }) {
  const { user } = useAuth()
  const firstName = (user?.name || '').split(' ')[0] || 'there'
  const now = new Date()
  const hour = now.getHours()
  const part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'
  const n = data?.followUpsTotal || 0
  const line = !data ? '' : n ? `${n} ${n === 1 ? 'lead needs' : 'leads need'} a follow-up` : 'No follow-ups waiting'
  return (
    <div className="rep-hello">
      <span className="face" aria-hidden="true">{firstName[0].toUpperCase()}</span>
      <div className="min-w-0">
        <p className="text-sm font-medium">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h1 className="text-[22px] leading-tight font-bold tracking-tight">Good {part}, {firstName}</h1>
        <p className="text-sm min-h-[20px]">{line}</p>
      </div>
    </div>
  )
}

// A month's goal. `main` is the metal card: billed sales, or new doctors for
// reps who have no sales goal.
function Goal({ title, goal, format = (n) => n, empty, main }) {
  const pct = Math.round(goal?.progress_pct || 0)
  return (
    <div className={main ? 'rep-metal' : 'r-card p-4'}>
      <p className={main ? 'text-[17px] font-semibold' : 'r-label'}>{title}</p>
      {goal ? (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <p className={main ? 'big' : 'r-num'}>{format(goal.current_value)}</p>
            <p className={`text-[15px] font-medium text-right ${main ? '' : 'r-soft'}`}>{pct}% of {format(goal.target)}</p>
          </div>
          <div className={main ? 'mt-3' : 'mt-2'}><ProgressBar pct={goal.progress_pct} /></div>
        </>
      ) : (
        <>
          <p className={main ? 'big' : 'r-num'}>—</p>
          {empty && <p className="text-sm">{empty}</p>}
        </>
      )}
    </div>
  )
}

export default function Home() {
  const { data, error, loading, reload } = useLoad(() => repApi.home())
  const month = data ? new Date(`${data.today}T12:00:00`).toLocaleString('en-US', { month: 'long' }) : ''
  const sales = data?.progress?.salesGoal
  const doctors = data?.progress?.doctorsGoal

  return (
    <div className="space-y-3">
      <Hello data={data} />
      <Link to="/rep/leads/new" className="r-btn flex items-center justify-center gap-2 w-full text-lg">
        <Plus size={22} /> Add a lead
      </Link>

      {loading && <Loading />}
      <ErrorBox error={error} onRetry={reload} />

      {data && (
        <>
          {data.salesTracked && (
            <Goal main title={`${month} sales (billed)`} goal={sales} format={money} empty="Waiting for Evident's month-to-date report." />
          )}
          <Goal main={!data.salesTracked} title={`New doctors in ${month}`} goal={doctors} />

          <div>
            <h2 className="text-xl font-bold tracking-tight r-ink mt-5 mb-2">Needs you today</h2>
            {data.needsYou.length === 0 ? (
              <Card><p className="text-sm r-soft">Nothing waiting on you. Nice.</p></Card>
            ) : (
              <div className="r-card r-list">
                {data.needsYou.map((item, i) => (
                  <Link
                    key={i}
                    to={item.leadId ? `/rep/leads/${item.leadId}` : `/rep/doctors/${item.clientId}`}
                    className="flex items-center gap-3 px-4 py-3 r-row"
                  >
                    <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${item.kind === 'shipped' ? 'bg-[var(--r-dot-green)]' : item.kind === 'waiting-first-case' ? 'bg-[var(--r-dot-amber)]' : 'bg-[var(--r-fill)]'}`} />
                    <span className="flex-1 text-sm r-ink">{item.text}</span>
                    <ChevronRight size={16} className="r-soft" />
                  </Link>
                ))}
              </div>
            )}
            {data.followUpsTotal > data.needsYou.filter((i) => i.kind === 'follow-up').length && (
              <p className="text-xs r-soft mt-2">
                {data.followUpsTotal} leads in all need a follow-up. <Link to="/rep/leads" className="r-link font-semibold">See Leads</Link>
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
