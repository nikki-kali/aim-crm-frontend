import { useEffect, useMemo, useRef, useState } from 'react'
import { change, dayLong, dayNumber, dayShort, has, monthName, num, weekday } from './format'
import { onSummary, Seen, Sr } from './parts'
import { motionOn, play, SOUNDS } from './device'

const LEFT = 34
const RIGHT = 350
const TOP = 10
const BOTTOM = 180
const VIEW_W = 358
const KEYS = { booked: ['Booked cases', 'bookedBefore', 'bookedAvg'], lab: ['Work in progress', 'labBefore', 'labAvg'] }
const TRENDS = { up: ['▲', 'Trending up'], down: ['▼', 'Trending down'], flat: ['▶', 'Steady'] }
const dash = (v, places = 0) => (has(v) ? num(v, places) : '–')

// Booked cases start at 0. Work in progress starts just under its lowest day,
// or small moves could not be seen.
function scaleFor(values, fromZero) {
  const list = values.filter(has)
  const high = list.length ? Math.max(...list) : 1
  const low = fromZero || !list.length ? 0 : Math.min(...list)
  const step = [5, 10, 20, 25, 50, 100, 200, 500, 1000].find((n) => (high - low) / n <= 3.6) || 2000
  const min = fromZero ? 0 : Math.max(0, Math.floor((low - step * 0.1) / step) * step)
  const max = Math.max(min + step, high + (high - min) * 0.07)
  const ticks = []
  for (let t = min; t <= max; t += step) ticks.push(t)
  return { min, max, ticks }
}

function Chart({ days, series, info, selected, onSelect }) {
  const [name, , avgKey] = KEYS[series]
  const n = days.length
  const gap = (RIGHT - LEFT) / n
  const px = (i) => LEFT + gap * (i + 0.5)
  const scale = useMemo(() => scaleFor([...days.flatMap((d) => [d[series], d[avgKey]]), info.lastMonthAverage], series === 'booked'), [days, series, avgKey, info])
  const yOf = (v) => (has(v) ? BOTTOM - ((BOTTOM - TOP) * (v - scale.min)) / (scale.max - scale.min) : null)
  // Everything that slides when the series changes: averages, daily dots, last month's line.
  const target = useMemo(() => [...days.map((d) => yOf(d[avgKey])), ...days.map((d) => yOf(d[series])), yOf(info.lastMonthAverage)], [days, series, scale]) // eslint-disable-line react-hooks/exhaustive-deps
  const [y, setY] = useState(target)
  const shown = useRef(target)
  useEffect(() => {
    const from = shown.current
    const put = (list) => { shown.current = list; setY(list) }
    if (from === target) return undefined
    if (!motionOn() || document.hidden || from.length !== target.length) { put(target); return undefined }
    let frame = 0
    let start = 0
    const step = (t) => {
      start = start || t
      const p = Math.min(1, (t - start) / 520)
      if (p >= 1) { put(target); return }
      const e = 1 - (1 - p) ** 3
      put(target.map((v, i) => (has(v) && has(from[i]) ? from[i] + (v - from[i]) * e : v)))
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])

  const at = y.length === 2 * n + 1 ? y : target
  // A missing day breaks the line instead of being drawn over.
  const runs = []
  at.slice(0, n).forEach((v, i) => {
    if (!has(v)) return
    if (i === 0 || !has(at[i - 1])) runs.push([])
    runs[runs.length - 1].push([px(i).toFixed(1), v.toFixed(1)])
  })
  const lineOf = (run) => run.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('')
  const area = runs.map((run) => `${lineOf(run)}L${run[run.length - 1][0]} ${BOTTOM}L${run[0][0]} ${BOTTOM}Z`).join('')
  const labels = n <= 5 ? days.map((_, i) => i) : [0, 1, 2, 3, 4].map((k) => Math.round((k * (n - 1)) / 4))
  const day = days[selected]
  const move = (v) => ({ transform: `translate(${px(selected)}px,${v}px)` })

  // A mouse picks on press. A finger picks on lift or sideways drag, so
  // scrolling the page leaves the day alone.
  const svg = useRef(null)
  const press = useRef(null)
  const pick = (e) => {
    const box = svg.current.getBoundingClientRect()
    if (box.width) onSelect(Math.floor((((e.clientX - box.left) / box.width) * VIEW_W - LEFT) / gap), scale)
  }
  const down = (e) => {
    if (!e.isPrimary || e.button > 0) return
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: e.pointerType === 'mouse' }
    if (press.current.drag) { svg.current.setPointerCapture?.(e.pointerId); pick(e) }
  }
  const drag = (e) => {
    const p = press.current
    if (!p || e.pointerId !== p.id) return
    const dx = Math.abs(e.clientX - p.x)
    if (!p.drag && dx > 6 && dx > Math.abs(e.clientY - p.y)) p.drag = true
    if (p.drag) pick(e)
  }
  const up = (e) => {
    const p = press.current
    if (!p || e.pointerId !== p.id) return
    if (p.drag || Math.abs(e.clientY - p.y) <= 10) pick(e)
    press.current = null
  }

  return (
    <svg ref={svg} className="chart-svg" viewBox="0 0 358 206" role="img" aria-label={`${name}: 5-day average, by working day. All daily counts are in the Day by day table.`}
      onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={() => { press.current = null }}>
      <defs><linearGradient id="lp-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#06babe" stopOpacity=".42" /><stop offset="1" stopColor="#06babe" stopOpacity="0" /></linearGradient></defs>
      <g className="axis">{scale.ticks.map((t) => (
        <g key={t}><line className={`grid${t === scale.min ? ' grid-base' : ''}`} x1={LEFT} x2={RIGHT} y1={yOf(t)} y2={yOf(t)} /><text className="tick" x={LEFT - 6} y={yOf(t)} dy="4" textAnchor="end">{t}</text></g>
      ))}</g>
      {/* No fill under WIP: its scale does not start at 0, so a filled area would mislead. */}
      {series === 'booked' && <path className="avg-area" fill="url(#lp-fade)" d={area} />}
      {has(at[2 * n]) && <line className="ref-line" x1={LEFT} x2={RIGHT} y1={at[2 * n]} y2={at[2 * n]} />}
      {days.map((d, i) => has(at[n + i]) && <circle key={d.day} className="dot-day" style={{ '--i': i }} cx={px(i).toFixed(1)} cy={at[n + i].toFixed(1)} r="2.6" />)}
      <path className="avg-line" pathLength="1" d={runs.map(lineOf).join('')} />
      <g className="marker">
        <g className="glide mx" style={move(0)}><line className="sel-line" y1={TOP} y2={BOTTOM} /></g>
        {has(day[series]) && <g className="glide md" style={move(yOf(day[series]))}><circle className="dot-sel" r="4.2" /></g>}
        {has(day[avgKey]) && <g className="glide ma" style={move(yOf(day[avgKey]))}><circle className="halo" r="11" /><circle className="dot-avg" r="5" /></g>}
      </g>
      {labels.map((i) => <text key={i} className="tick" x={px(i).toFixed(1)} y="200" textAnchor="middle">{dayNumber(days[i].day)}</text>)}
    </svg>
  )
}

export default function Trend({ trend, month }) {
  const days = trend.days
  const n = days.length
  const [series, setSeries] = useState('booked')
  const [selected, setSelected] = useState(n - 1)
  const [spoken, setSpoken] = useState('')
  const at = Math.min(selected, n - 1)
  if (!n) return <p className="empty">No figures yet.</p>
  const info = trend[series]
  const [name, beforeKey, avgKey] = KEYS[series]
  const day = days[at]

  const select = (i) => {
    const next = Math.max(0, Math.min(n - 1, i))
    if (next === at) return false
    setSelected(next)
    // A busier day sounds higher.
    const values = days.map((d) => d[series]).filter(has)
    const low = Math.min(...values)
    const v = days[next][series]
    if (has(v)) play([[620 + (420 * (v - low)) / (Math.max(...values) - low || 1), 0, 0.09, 0.05]])
    return true
  }
  // The buttons say the day out loud for VoiceOver. Dragging does not, so it
  // never talks over itself.
  const step = (by) => {
    const next = Math.max(0, Math.min(n - 1, at + by))
    const moved = select(next)
    if (!moved) play(SOUNDS.end)
    const d = days[next]
    const say = (v, places) => (has(v) ? num(v, places) : 'not available')
    setSpoken(`${moved ? '' : by > 0 ? 'This is the latest day. ' : 'This is the first day. '}${weekday(d.day)}, ${dayLong(d.day)}. ${name} ${say(d[series])}. Same working day last month, ${dayLong(d.before)}, ${say(d[beforeKey])}. 5-day average ${say(d[avgKey], 1)}.`)
  }
  const keys = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -n, End: n }[e.key]
    if (!by) return
    e.preventDefault()
    step(by)
  }
  const direction = TRENDS[info.direction]

  return (
    <>
      <Seen as="section" className="trend" aria-label="Daily trend">
        <div className="pane-chart">
          <div className="switch" data-on={series === 'booked' ? 'b' : 'w'} role="group" aria-label="Trend to show">
            {Object.keys(KEYS).map((k) => <button key={k} type="button" className="switch-opt" aria-pressed={k === series} onClick={() => { play(SOUNDS.tick); setSeries(k) }}>{KEYS[k][0]}</button>)}
          </div>
          <div className="trend-panel" key={series}>
            <p className="trend-dir">{direction ? <><span aria-hidden="true">{direction[0]}</span> {direction[1]}</> : 'Not enough days for a trend yet'}</p>
            <div className="stats">
              <div><p className="stat-label">5-day average</p><p className="stat-value">{num(info.average, 1)}</p><p className="stat-note">{has(info.change) && <>{change(info.change)} <Sr>against {num(info.previous, 1)}</Sr> vs prior 5 days</>}</p></div>
              <div><p className="stat-label">Month average</p><p className="stat-value">{num(info.monthAverage, 1)}</p><p className="stat-note">{n} working {n === 1 ? 'day' : 'days'}</p></div>
            </div>
          </div>
          <div className="readout">
            <span className="r-day">{weekday(day.day).slice(0, 3)} <b>{dayShort(day.day)}</b></span> <span>5-day avg <b>{dash(day[avgKey], 1)}</b></span> <span>That day <b>{dash(day[series])}</b></span> <span>{dayShort(day.before)} <b>{dash(day[beforeKey])}</b></span>
          </div>
          <div className="steps" role="group" aria-label="Day shown" onKeyDown={keys}>
            <button type="button" className="step" aria-disabled={at === 0} onClick={() => step(-1)}>Previous day</button>
            <button type="button" className="step" aria-disabled={at === n - 1} onClick={() => step(1)}>Next day</button>
          </div>
          <p className="sr" aria-live="polite">{spoken}</p>
          <Chart days={days} series={series} info={info} selected={at} onSelect={select} />
          <ul className="key">
            <li className="key-item key-avg"><i className="key-mark" />5-day average</li>
            <li className="key-item key-day"><i className="key-mark" />Daily count</li>
            {has(info.lastMonthAverage) && <li className="key-item key-ref"><i className="key-mark" />Last month&apos;s average, {dayShort(info.lastMonthFrom)} to {info.lastMonthTo.slice(0, 7) === info.lastMonthFrom.slice(0, 7) ? dayNumber(info.lastMonthTo) : dayShort(info.lastMonthTo)} <span className="ref-value">{num(info.lastMonthAverage, 1)}</span></li>}
          </ul>
          <p className="chart-hint">Tap or drag to see a day</p>
        </div>
      </Seen>
      <details className="days">
        <summary className="days-summary" onClick={onSummary}><span>Day by day</span><span className="when-closed">Show</span><span className="when-open">Hide</span></summary>
        <table className="days-table">
          <caption className="sr">Booked cases and work in progress by working day in {monthName(month)}, against the same working day last month</caption>
          <thead><tr>{['Date', 'Booked', 'Booked last month', 'WIP', 'WIP last month'].map((h) => <th scope="col" key={h}>{h}</th>)}</tr></thead>
          <tbody>{[...days].reverse().map((d) => (
            <tr key={d.day}><th scope="row">{weekday(d.day).slice(0, 3)}, {dayShort(d.day)}</th><td>{dash(d.booked)}</td><td>{dash(d.bookedBefore)}</td><td>{dash(d.lab)}</td><td>{dash(d.labBefore)}</td></tr>
          ))}</tbody>
        </table>
      </details>
    </>
  )
}
