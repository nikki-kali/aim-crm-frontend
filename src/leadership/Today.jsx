import { change, count, dayLong, dayShort, has, labToday, money, monthName, num, ordinal, percent } from './format'
import { About, Count, Duel, Fold, Row, Seen, Sr } from './parts'
import Trend from './Trend'

const Figure = ({ label, value, children }) => (
  <div className="figure"><p className="figure-label">{label}</p><p className="figure-value"><Count>{value}</Count></p><p className="figure-sub">{children}</p></div>
)

export default function Today({ summary: s }) {
  const t = s.today
  // Before tonight's figures arrive the newest day is the last working day, so name it.
  const when = s.asOf === labToday() ? 'today' : dayShort(s.asOf)
  const days = s.trend.days
  const busiest = Math.max(1, ...days.map((d) => d.booked || 0))
  const most = Math.max(1, t.bookedCount || 0, t.bookedCountBefore || 0)
  const width = (v) => ({ width: `${((v / most) * 100).toFixed(1)}%` })
  const light = (key) => (s.scorecard.find((x) => x.key === key) || {}).light
  const avg = s.trend.booked
  const { soFar, total } = s.workingDays
  return (
    <main className="page">
      <div className="hero" data-win="">
        <div className="hero-main">
          <div><p className="hero-label">Booked {when}</p><p className="hero-value"><Count>{money(t.booked)}</Count></p><p className="hero-sub">{count(t.bookedCount, 'case')}</p></div>
          <div>
            <svg className="hero-bars" viewBox={`0 0 ${Math.max(1, days.length) * 8 - 2} 84`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
              {days.map((d, i) => has(d.booked) && <rect key={d.day} className={i === days.length - 1 ? 'now' : undefined} style={{ '--i': i }} x={i * 8} y={84 - (d.booked / busiest) * 84} width="5.5" height={(d.booked / busiest) * 84} rx="2" />)}
            </svg>
            <p className="hero-cap">{monthName(s.month)}, by day</p>
          </div>
        </div>
        <div className="hero-vs">
          <p className="vs-cap" aria-hidden="true">Cases, same working day last month</p>
          <Sr>{count(t.bookedCount, 'case')} on {dayLong(s.asOf)}, against {has(t.bookedCountBefore) ? num(t.bookedCountBefore) : 'no figure'} on {dayLong(s.compareDay)}, the same working day last month.</Sr>
          <div aria-hidden="true">
            <p className="vs-row"><span>{dayShort(s.asOf)}</span><span className="vs-lane"><i className="now" style={width(t.bookedCount || 0)} /></span><b>{num(t.bookedCount)}</b></p>
            <p className="vs-row"><span>{dayShort(s.compareDay)}</span><span className="vs-lane"><i style={width(t.bookedCountBefore || 0)} /></span><b>{num(t.bookedCountBefore)}</b></p>
          </div>
        </div>
      </div>
      <ul className="pane brief">
        <Row label="5-day average" note={has(avg.change) && <><Sr>cases a day, </Sr><span aria-hidden="true">{avg.change < 0 ? '▼' : '▲'} </span>{percent(Math.abs(avg.change))}<Sr> {avg.change < 0 ? 'below' : 'above'} the 5 working days before</Sr></>}>{num(avg.average, 1)}</Row>
        <Row light={light('bookedForecastLast')} label="Booked forecast" note={<>{change(s.booked.vsLastMonth)}<Sr> against {monthName(s.lastMonth)}</Sr></>}>{money(s.booked.forecast)}</Row>
      </ul>
      <section className="figure-grid" aria-label="Other figures">
        <Figure label={`Invoiced ${when}`} value={money(t.invoiced)}>{count(t.invoicedCount, 'case')}</Figure>
        <Figure label={`Receipts ${when}`} value={money(t.receipts)}>{count(t.receiptsCount, 'payment')}</Figure>
        <Figure label="Cases in lab" value={num(s.lab.count)}>{money(s.lab.value)} value{has(s.lab.change) && <><br />{change(s.lab.change)} vs {dayShort(s.compareDay)}</>}</Figure>
        <Figure label="On hold" value={num(s.lab.holdCount)}>{money(s.lab.holdValue)} value</Figure>
      </section>
      <section>
        <h2 className="block-title">Month so far</h2>
        <Seen className="days-gone">
          <p className="gone-text"><span>Working days</span><b>{soFar} of {total}</b></p>
          <div className="cells" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={`cell${i < soFar ? ' done' : ''}${i === soFar - 1 ? ' last' : ''}`} style={{ '--i': i }} />)}</div>
        </Seen>
        <ul className="pane">
          <Duel label="Invoiced so far" light={light('invoicedSoFar')} better="up" figures={s.invoicedSoFar} />
          <Duel label="Receipts so far" light={light('receiptsSoFar')} better="up" figures={s.receiptsSoFar} />
        </ul>
      </section>
      <Fold name="Daily trend" sub="Chart and table"><Trend trend={s.trend} month={s.month} /></Fold>
      <About>
        <li>WIP is work in progress: the cases in the lab.</li>
        <li>Last month means the same working day: {dayLong(s.asOf)} is the {ordinal(soFar)}, so it is compared with {dayLong(s.compareDay)}.</li>
        <li>Only working days count. Weekends and holidays are left out.</li>
        <li>Daily counts come from EviSmart&apos;s nightly emails. Cancelled cases, test records and cases still being entered are left out.</li>
        <li>A dash means there is no figure for that day.</li>
        <li>Lights use the approved targets.</li>
      </About>
    </main>
  )
}
