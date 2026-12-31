import { Link } from 'react-router-dom'
import { count, dayShort, has, money, num, percent, weekdaysBehind } from './format'
import { Count, Flag, Goal, Sr, Tooth, LIGHT_WORDS } from './parts'
import { DotsArt, GaugeArt, MonthsArt, Ring, Spark } from './art'
import { play, SOUNDS } from './device'

const lightOf = (s, key) => (s.scorecard.find((x) => x.key === key) || {}).light || null

// What each section's tile says, also used at the top of its window.
export function tileFor(key, s) {
  const slow = s.scorecard.find((x) => x.key === 'slowDoctors') || {}
  if (key === 'sales') {
    const light = lightOf(s, 'invoicedForecastLast')
    const c = s.invoiced.vsLastMonth
    return { name: 'Sales', light, value: money(s.invoiced.forecast), sub: 'Invoiced forecast', note: has(c) ? `${c < 0 ? '−' : '+'}${Math.abs(c).toFixed(1)}%` : 'N/A', better: 'up', art: <MonthsArt months={s.months} forecast={s.invoiced.forecast} light={light} /> }
  }
  if (key === 'production') {
    const light = lightOf(s, 'over10Days')
    return { name: 'Production', light, value: percent(s.speed.over10), sub: 'Took over 10 days', note: 'Limit 25%', better: 'down', art: <GaugeArt value={s.speed.over10} limit={25} light={light} /> }
  }
  if (key === 'cash') {
    const light = lightOf(s, 'owedOver90')
    return { name: 'Cash', light, value: percent(s.owed.over90), sub: 'Owed over 90 days', note: 'Limit 25%', better: 'down', art: <GaugeArt value={s.owed.over90} limit={25} light={light} /> }
  }
  return {
    name: 'Doctors & Reps', light: slow.light, value: has(slow.value) ? `${slow.value} of ${s.doctors.regular}` : 'N/A', sub: 'Slowing or quiet', note: 'Limit 5', better: 'down',
    art: <DotsArt hot={slow.value || 0} total={s.doctors.regular} light={slow.light} />,
  }
}
export const TILES = ['sales', 'production', 'cash', 'doctors']

const WORDS = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen']
function headline(n) {
  if (n.red) return `${WORDS[n.red]} ${n.red === 1 ? 'needs' : 'need'} attention`
  if (n.amber) return `${WORDS[n.amber]} slipping`
  return n.green ? 'All on target' : 'No figures to compare yet'
}
const TREND = { up: ['▲', 'up'], down: ['▼', 'down'], flat: ['▶', 'steady'] }

export default function Home({ summary: s, name, onMenu }) {
  const now = new Date()
  const hour = now.getHours()
  const n = { red: 0, amber: 0, green: 0 }
  for (const x of s.scorecard) if (x.light) n[x.light]++
  const trend = TREND[s.trend.booked.direction]
  const link = (key, className, i) => ({ to: `/leadership/${key}`, state: { fromHome: true }, 'data-tile': key, className: `btn ${className}`, style: i === undefined ? undefined : { '--n': i }, onClick: () => play(SOUNDS.open) })
  return (
    <main className="page">
      <div className="hello">
        <button type="button" className="face" aria-haspopup="dialog" data-menu="" onClick={onMenu}>
          <span className="face-letter" aria-hidden="true">{name.charAt(0)}</span>
          <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M3 4.7l3 3 3-3" /></svg>
          <Sr>Menu</Sr>
        </button>
        <div className="hello-text">
          <p className="hello-date">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1 className="headline" tabIndex={-1}>{hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, {name}</h1>
          <p className="hello-sub">{headline(n)}</p>
        </div>
      </div>
      {weekdaysBehind(s.asOf) > 2 && <p className="note late">Newer numbers have not arrived. These are from {dayShort(s.asOf)}.</p>}
      <nav className="menu" aria-label="Sections">
        <Link {...link('scorecard', 'btn-scorecard')}>
          <Ring scorecard={s.scorecard} />
          <span>
            <span className="btn-name">Scorecard</span>
            <span className="lights">{['red', 'amber', 'green'].map((l) => <Flag key={l} light={l}>{n[l]}</Flag>)}</span>
            <span className="limits">Approved targets</span>
          </span>
        </Link>
        <Link {...link('today', 'btn-today', 0)}>
          <span>
            <span className="btn-name">Today</span>
            <span className="btn-value"><Count>{money(s.today.booked)}</Count></span>
            <span className="btn-sub">{count(s.today.bookedCount, 'case')} booked</span>
          </span>
          <span>
            <Spark values={s.trend.days.map((d) => d.bookedAvg)} />
            {trend && <span className="spark-cap"><Sr>5-day trend is {trend[1]}</Sr><span aria-hidden="true">{trend[0]} 5-day trend</span></span>}
          </span>
        </Link>
        {TILES.map((key, i) => {
          const t = tileFor(key, s)
          return (
            <Link key={key} {...link(key, 'btn-section', i + 1)}>
              <span className="btn-top"><span className="btn-name">{t.name}</span><Tooth light={t.light} />{t.light && <Sr>{LIGHT_WORDS[t.light]}</Sr>}</span>
              <span className="btn-value"><Count>{t.value}</Count></span>
              {t.art}
              <span className="btn-sub">{t.sub}</span>
              <span className="btn-note"><span>{t.note}</span><Goal better={t.better} /></span>
            </Link>
          )
        })}
      </nav>
    </main>
  )
}
