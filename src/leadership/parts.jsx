import { useEffect, useRef, useState } from 'react'
import { change, has, money, monthName, num, percent } from './format'
import { motionOn, play, SOUNDS } from './device'

const MARKS = { red: 'M0 -3.6V.9M0 3.6v.01', amber: 'M-2.9 0H2.9', green: 'M-3.2 .2L-.7 2.7L3.4 -2.7' }
export const LIGHT_WORDS = { red: 'Red', amber: 'Amber', green: 'Green' }
export const Sr = ({ children }) => <span className="sr">{children}</span>

export function Tooth({ light }) {
  if (!light) return null
  return (
    <svg className={`tooth tooth-${light}`} viewBox="-8 -9 16 18" aria-hidden="true" focusable="false">
      <rect className="tooth-body" x="-7" y="-8" width="14" height="16" rx="5" />
      <path className="tooth-mark" d={MARKS[light]} />
    </svg>
  )
}

// Which way is better.
export function Goal({ better }) {
  return (
    <span className="goal">
      <Sr>{better === 'up' ? 'Higher is better' : 'Lower is better'}</Sr>
      <span aria-hidden="true">Goal</span>
      <svg className={better === 'up' ? 'ar' : 'ar down'} viewBox="0 0 10 12" aria-hidden="true" focusable="false"><path d="M5 11V1.8M1.3 5.3L5 1.6l3.7 3.7" /></svg>
    </span>
  )
}

export function Flag({ light, children }) {
  if (!light) return <span className="flag">{children}</span>
  return <span className={`flag flag-${light}`}><Tooth light={light} />{children}<Sr> {light}</Sr></span>
}

export function Row({ light, label, under, note, better, children }) {
  return (
    <li className="mrow">
      <Tooth light={light} />
      <span>{light && <Sr>{LIGHT_WORDS[light]}: </Sr>}{label}{under && <small className="under">{under}</small>}</span>
      <b>{children}{note && <small>{note}</small>}</b>
      {better && <Goal better={better} />}
    </li>
  )
}

// The 13 numbers with a light, worded once for every screen that shows them.
const LIGHTS = {
  invoicedForecastLast: ['Invoiced forecast', 'vs last month', change],
  invoicedForecastAverage: ['Invoiced forecast', 'vs 3-month average', change],
  owedOver90: ['Owed over 90 days', '', percent],
  invoicedSoFar: ['Invoiced so far', 'vs last month', change],
  slowDoctors: ['Doctors slowing or quiet', '', num],
  bookedForecastLast: ['Booked forecast', 'vs last month', change],
  turnaround: ['Turnaround', 'vs 3-month average', change],
  over10Days: ['Took over 10 days', '', percent],
  bookedForecastAverage: ['Booked forecast', 'vs 3-month average', change],
  bookToBill: ['Booked ÷ invoiced', '', (v) => num(v, 2)],
  receiptsSoFar: ['Receipts so far', 'vs last month', change],
  open30Days: ['Open 30+ days', '', num],
  newDoctors: ['New or returning doctors', '', num],
}
export function LightRow({ item }) {
  const [label, under, show] = LIGHTS[item.key]
  return <Row light={item.light} label={label} under={under} better={item.better}>{show(item.value)}</Row>
}

const Toggle = ({ closed = 'Show', open = 'Hide' }) => <><span className="when-closed">{closed}</span><span className="when-open">{open}</span></>

export const onSummary = (e) => play(e.currentTarget.parentNode.open ? SOUNDS.back : SOUNDS.slide)

export function Fold({ name, sub, open = false, about = false, children }) {
  return (
    <details className={`pane fold${about ? ' about' : ''}`} open={open || undefined}>
      <summary className="fold-top" onClick={onSummary}>
        {about ? <h2 className="fold-name">{name}</h2> : <span><h2 className="fold-name">{name}</h2>{sub && <span className="fold-sub">{sub}</span>}</span>}
        <Toggle />
      </summary>
      {children}
    </details>
  )
}

export const About = ({ children }) => <Fold name="About these numbers" about><ul>{children}</ul></Fold>

// The first five, then the rest behind "Show all".
export function ShortList({ items, className, render }) {
  const list = (part) => <ul className={className}>{part.map(render)}</ul>
  return (
    <>
      {list(items.slice(0, 5))}
      {items.length > 5 && (
        <details className="more">
          <summary onClick={onSummary}><Toggle closed={`Show all ${items.length}`} open="Show fewer" /></summary>
          {list(items.slice(5))}
        </details>
      )}
    </>
  )
}

// v: how full the bar is, 0 to 100. Missing: no bar.
export function Bar({ label, value, small, v, tone = '' }) {
  return (
    <li className="bar-row">
      <span>{label}</span>
      <b>{value}{small && <small> {small}</small>}</b>
      {has(v) && <span className="lane" aria-hidden="true"><span className={`fill ${tone}`} style={{ '--v': Math.max(0, Math.min(100, v)).toFixed(1) }} /></span>}
    </li>
  )
}

export function Seen({ as: Tag = 'div', className = '', children, ...rest }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(!('IntersectionObserver' in window))
  useEffect(() => {
    if (seen) return undefined
    const watch = new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) setSeen(true) }, { rootMargin: '0px 0px -12% 0px' })
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [seen])
  return <Tag ref={ref} data-in="" className={`${className}${seen ? ' in' : ''}`} {...rest}>{children}</Tag>
}

// This month against last month to the same working day.
export function Duel({ label, light, better, figures }) {
  const most = Math.max(figures.now || 0, figures.before || 0)
  const line = (name, value, tone) => (
    <div className="meter">
      <span>{name}</span>
      <span className="lane" aria-hidden="true">{has(value) && <span className={`fill ${tone}`} style={{ '--v': (most ? Math.max(0, (value / most) * 100) : 0).toFixed(1) }} />}</span>
      <b>{money(value)}</b>
    </div>
  )
  return (
    <Seen as="li" className="duel">
      <p className="duel-top"><span>{label} <Goal better={better} /></span><Flag light={light}>{change(figures.change)}</Flag></p>
      {line('This month', figures.now, 'fill-now')}
      {line('Last month', figures.before, '')}
    </Seen>
  )
}

// Two bars a month, with an outline for the forecast. bars: [[value, forecast], [value, forecast]]
export function MonthBars({ label, months, keys, legend }) {
  const all = months.flatMap((m) => m.bars.flat()).filter(has)
  const top = Math.max(1, ...all)
  const h = (v) => Math.max(0, (v / top) * 99)
  return (
    <div className="pane pad">
      <svg className="months" viewBox="0 0 326 132" role="img" aria-label={label}>
        {months.map((m, i) => (
          <g key={m.month}>
            {m.bars.map(([value, forecast], n) => {
              const x = 6 + 66 * i + 25 * n
              return (
                <g key={keys[n]}>
                  {has(forecast) && <rect className={`ghost${n}`} x={x + 0.6} y={110 - h(forecast)} width="20.8" height={h(forecast)} rx="3" />}
                  {has(value) && <rect className={`bar${n}`} x={x} y={110 - h(value)} width="22" height={h(value)} rx="3" />}
                </g>
              )
            })}
            <text className="tick" x={29.5 + 66 * i} y="128" textAnchor="middle">{monthName(m.month).slice(0, 3)}</text>
          </g>
        ))}
      </svg>
      <ul className="key">{legend.map((name, i) => <li className="key-item" key={name}><i className={`sw sw${i}`} />{name}</li>)}</ul>
    </div>
  )
}

export function Table({ caption, head, rows, long = false }) {
  return (
    <table className={`days-table${long ? ' long' : ''}`}>
      <caption className="sr">{caption}</caption>
      <thead><tr>{head.map((h) => <th scope="col" key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map(([first, ...cells]) => <tr key={first}><th scope="row">{first}</th>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
    </table>
  )
}

// A figure that counts up once when its window opens. Screen readers get the
// final figure straight away.
export function Count({ children }) {
  return <Counting key={children} text={children} />
}
function Counting({ text }) {
  const ref = useRef(null)
  useEffect(() => {
    const m = text.match(/[\d,.]*\d/)
    if (!m || document.hidden || !motionOn()) return undefined
    const el = ref.current
    const end = parseFloat(m[0].replace(/,/g, ''))
    const places = (m[0].split('.')[1] || '').length
    let start = 0
    let frame = 0
    const finish = () => { cancelAnimationFrame(frame); el.textContent = text }
    const timer = setTimeout(finish, 1300)
    const step = (t) => {
      start = start || t
      const p = Math.min(1, (t - start) / 950)
      if (p >= 1) { finish(); return }
      const v = end * (1 - (1 - p) ** 4)
      el.textContent = text.replace(m[0], v.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places }))
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => { clearTimeout(timer); finish() }
  }, [text])
  return <><Sr>{text}</Sr><span aria-hidden="true" ref={ref}>{text}</span></>
}

