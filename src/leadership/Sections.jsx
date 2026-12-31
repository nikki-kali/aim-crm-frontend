// Scorecard, Sales, Production, Cash, and Doctors & Reps.
import { change, count, dayShort, has, money, moneyK, monthName, monthShort, num, percent } from './format'
import { About, Bar, Count, Duel, Fold, LightRow, LIGHT_WORDS, MonthBars, Row, ShortList, Sr, Table, Tooth } from './parts'
import { Ring } from './art'
import { tileFor } from './Home'

const only = (s, ...keys) => keys.map((k) => s.scorecard.find((x) => x.key === k)).filter(Boolean)
const Block = ({ title, children }) => <section><h2 className="block-title">{title}</h2>{children}</section>
const biggest = (list) => Math.max(0, ...list.filter(has))
const of = (v, top) => (has(v) ? (top ? (v / top) * 100 : 0) : null)
const Empty = ({ children }) => <p className="empty">{children}</p>

const InLab = ({ s, children }) => (
  <Block title="In the lab">
    <ul className="pane">
      <Row label="Cases" note={has(s.lab.change) && `${change(s.lab.change)} vs ${dayShort(s.compareDay)}`}>{num(s.lab.count)}</Row>
      {children}
    </ul>
  </Block>
)

function Scorecard({ s }) {
  const missing = s.scorecard.filter((x) => !x.light)
  return (
    <>
      {['red', 'amber', 'green'].map((light) => {
        const items = s.scorecard.filter((x) => x.light === light)
        return items.length > 0 && (
          <section key={light}>
            <h2 className="block-title light-title"><Tooth light={light} /><Sr>{LIGHT_WORDS[light]}: </Sr>{items.length}</h2>
            <ul className="pane">{items.map((x) => <LightRow item={x} key={x.key} />)}</ul>
          </section>
        )
      })}
      {missing.length > 0 && <Block title="No figure yet"><ul className="pane">{missing.map((x) => <LightRow item={x} key={x.key} />)}</ul></Block>}
      <Block title="Monthly goals">
        <ul className="pane">
          <Row label="Booked">{has(s.goals.booked) ? money(s.goals.booked) : 'Not set'}</Row>
          <Row label="Invoiced">{has(s.goals.invoiced) ? money(s.goals.invoiced) : 'Not set'}</Row>
        </ul>
      </Block>
      <InLab s={s} />
      <About><li>Lights use the approved targets.</li></About>
    </>
  )
}

function Sales({ s }) {
  const last = s.months.length - 1
  const now = monthShort(s.month)
  const range = `${monthName(s.months[0].month)} to ${monthName(s.month)}`
  const byMonth = (row) => s.months.map((m, i) => [i === last ? `${now} so far` : monthShort(m.month), ...row(m, i)])
  const step = (i) => {
    const a = s.months[i - 1]
    const b = s.months[i]
    return a && a.invoiced && has(b.invoiced) ? change((b.invoiced / a.invoiced - 1) * 100) : ''
  }
  return (
    <>
      <Block title="Booked and invoiced">
        <MonthBars label={`Booked and invoiced by month, ${range}. The table has the figures.`} keys={['booked', 'invoiced']} legend={['Booked', 'Invoiced', 'Forecast']}
          months={s.months.map((m, i) => ({ month: m.month, bars: [[m.booked, i === last ? s.booked.forecast : null], [m.invoiced, i === last ? s.invoiced.forecast : null]] }))} />
      </Block>
      <Fold name="Month by month">
        <Table caption="Booked and invoiced by month" head={['Month', 'Booked', 'Invoiced', 'Change']}
          rows={[...byMonth((m, i) => [money(m.booked), money(m.invoiced), i === last ? '' : step(i)]), [`${now} forecast`, money(s.booked.forecast), money(s.invoiced.forecast), change(s.invoiced.vsLastMonth)]]} />
        <Table caption="Cases invoiced and booked divided by invoiced" head={['Month', 'Cases invoiced', 'Booked ÷ invoiced']}
          rows={byMonth((m) => [num(m.cases), has(m.booked) && m.invoiced ? num(m.booked / m.invoiced, 2) : 'N/A'])} />
      </Fold>
      <Block title={monthName(s.month)}>
        <ul className="pane">{only(s, 'invoicedForecastLast', 'invoicedForecastAverage', 'invoicedSoFar', 'bookedForecastLast', 'bookedForecastAverage', 'bookToBill').map((x) => <LightRow item={x} key={x.key} />)}</ul>
      </Block>
      <Block title="Invoiced, AIM and KH">
        <MonthBars label={`Invoiced by lab, ${range}. The table has the figures.`} keys={['aim', 'kh']} legend={['AIM', 'KH']} months={s.months.map((m) => ({ month: m.month, bars: [[m.aim, null], [m.kh, null]] }))} />
      </Block>
      <Fold name="AIM and KH by month">
        <Table caption="Invoiced by lab" head={['Month', 'AIM', 'KH']}
          rows={[...byMonth((m) => [money(m.aim), money(m.kh)]), [`${now} forecast`, money(s.months[last].aimForecast), money(s.months[last].khForecast)]]} />
      </Fold>
      <About><li>Forecasts count working days only. Weekends and holidays are left out.</li></About>
    </>
  )
}

function Production({ s }) {
  const last = s.months.length - 1
  const now = `${monthShort(s.month)} so far`
  const slowest = biggest(s.months.map((m) => m.turnaround)) * 1.05
  const over = biggest([s.speed.over10, s.speed.over10Average]) * 1.05
  const ages = s.lab.ages
  return (
    <>
      <Block title="Speed"><ul className="pane">{only(s, 'turnaround', 'over10Days').map((x) => <LightRow item={x} key={x.key} />)}</ul></Block>
      <Block title="Turnaround, days">
        <div className="pane pad"><ul className="bars in">
          {s.months.map((m, i) => <Bar key={m.month} label={i === last ? now : monthShort(m.month)} value={num(m.turnaround, 1)} v={of(m.turnaround, slowest)} tone={i === last ? 'fill-now' : ''} />)}
        </ul></div>
      </Block>
      <Block title="Took over 10 days">
        <div className="pane pad"><ul className="bars in">
          <Bar label="3-month average" value={percent(s.speed.over10Average)} v={of(s.speed.over10Average, over)} />
          <Bar label={now} value={percent(s.speed.over10)} v={of(s.speed.over10, over)} tone="fill-now" />
        </ul></div>
      </Block>
      <Block title="Open cases by age">
        <div className="pane pad">
          {ages
            ? <ul className="bars in">{['0 to 4 days', '5 to 9 days', '10 to 14 days', '15 to 29 days', '30 days or more'].map((label, i) => <Bar key={label} label={label} value={num(ages[i])} v={of(ages[i], biggest(ages))} />)}</ul>
            : <Empty>No figures yet.</Empty>}
        </div>
      </Block>
      <InLab s={s}>
        <Row label={`Expected to ship, ${monthName(s.month)}`}>{money(s.lab.shipThisMonth)}</Row>
        <Row label={`Expected to ship, ${monthName(s.nextMonth)}`}>{money(s.lab.shipNextMonth)}</Row>
      </InLab>
      <About>
        <li>Open cases by age come from the CRM, so they can differ by a few from the cases in lab. Cases already invoiced, on hold or still being entered are left out.</li>
        <li>Turnaround and cases over 10 days count calendar days, as in the approved targets.</li>
      </About>
    </>
  )
}

function Cash({ s }) {
  const [receipts] = only(s, 'receiptsSoFar')
  const parts = [['Current', s.owed.current], ['30 days', s.owed.d30], ['60 days', s.owed.d60], ['90 days or more', s.owed.d90]]
  const top = biggest(parts.map((p) => p[1]))
  return (
    <>
      <Block title="Receipts">
        <ul className="pane">
          <Duel label="So far" light={receipts.light} better="up" figures={s.receiptsSoFar} />
          <Row label="Collected vs invoiced">{percent(s.receiptsSoFar.ofInvoiced, 0)}</Row>
        </ul>
      </Block>
      <Block title={`Owed to us, ${money(s.owed.total)}`}>
        <div className="pane pad"><ul className="bars in">
          {parts.map(([label, v]) => <Bar key={label} label={label} value={has(v) && s.owed.total ? `${moneyK(v)}, ${percent((v / s.owed.total) * 100, 0)}` : moneyK(v)} v={of(v, top)} tone={label.startsWith('90') ? 'fill-red' : ''} />)}
        </ul></div>
      </Block>
    </>
  )
}

function Doctors({ s }) {
  const { slow, growing, fresh, top } = s.doctors
  const most = biggest(s.reps.rows.filter((r) => !r.house).map((r) => r.soFar))
  const pace = (r) => (has(r.change) ? change(r.change) : r.pace > 0 ? 'new' : '')
  return (
    <>
      <Fold name="Slowing or quiet" sub="Pace this month, of usual" open>
        {slow.length ? <ShortList items={slow} className="bars in" render={(d, i) => <Bar key={`${d.name}${i}`} label={d.name} value={money(d.pace)} small={`of ${money(d.usual)}`} v={of(d.pace, d.usual)} tone="fill-red" />} /> : <Empty>No regular doctor is slowing.</Empty>}
      </Fold>
      <Fold name="Growing" sub="Pace this month, vs 3-month average">
        {growing.length ? <ShortList items={growing} render={(d, i) => <Row key={`${d.name}${i}`} label={d.name} note={change(d.change)}>{money(d.pace)}</Row>} /> : <Empty>None so far this month.</Empty>}
      </Fold>
      <Fold name="New or returning" sub={`${count(fresh.length, 'doctor')}, invoiced so far`}>
        {fresh.length ? <ShortList items={fresh} render={(d, i) => <Row key={`${d.name}${i}`} label={d.name} under={d.brand}>{money(d.soFar)}</Row>} /> : <Empty>None so far this month.</Empty>}
      </Fold>
      <Fold name="Top 10" sub="Invoiced so far, vs 3-month average">
        {top.length ? <ShortList items={top} render={(d, i) => <Row key={`${d.name}${i}`} label={d.name} under={d.brand} note={has(d.change) ? change(d.change) : 'new'}>{money(d.soFar)}</Row>} /> : <Empty>Nothing invoiced yet this month.</Empty>}
      </Fold>
      <Fold name="Sales reps" sub="Invoiced so far, pace vs 3-month average">
        <ul className="bars in">{s.reps.rows.map((r) => <Bar key={r.name} label={r.name} value={money(r.soFar)} small={pace(r)} v={r.house ? null : of(r.soFar, most)} tone="fill-now" />)}</ul>
        <Table long caption="Invoiced by sales rep" head={['Rep', ...s.reps.months.map(monthShort), `${monthShort(s.month)} pace`]} rows={s.reps.rows.map((r) => [r.name, ...r.months.map((v) => num(v)), num(r.pace)])} />
      </Fold>
      <About><li>Pace counts working days only: {s.workingDays.soFar} so far, {s.workingDays.total} in {monthName(s.month)}.</li></About>
    </>
  )
}

const DETAIL = { scorecard: Scorecard, sales: Sales, production: Production, cash: Cash, doctors: Doctors }

export default function Section({ name, summary: s }) {
  const Detail = DETAIL[name]
  const tile = name === 'scorecard' ? null : tileFor(name, s)
  return (
    <main className="page">
      <div data-win="">
        <div className="soon-hero">
          {tile ? <><p className="soon-value"><Count>{tile.value}</Count></p><p className="soon-sub">{tile.sub}</p>{tile.art}</> : <Ring scorecard={s.scorecard} />}
        </div>
      </div>
      <Detail s={s} />
    </main>
  )
}
