// The small pictures on the opening tiles, repeated at the top of each window.
import { has, monthShort } from './format'

const TONE = { red: undefined, amber: 'var(--amber)', green: 'var(--green)' }

export function Ring({ scorecard }) {
  const lit = ['red', 'amber', 'green'].flatMap((light) => scorecard.filter((s) => s.light === light).map(() => light))
  const n = lit.length || 1
  const at = (deg) => { const a = (deg * Math.PI) / 180; return `${(62 * Math.sin(a)).toFixed(2)} ${(-62 * Math.cos(a)).toFixed(2)}` }
  const each = 360 / n
  const gap = Math.min(3.15, each / 6)
  return (
    <svg className="dial" viewBox="-74 -74 148 148" aria-hidden="true" focusable="false">
      <circle className="ring-track" r="50" />
      {lit.map((light, i) => (
        <path key={i} className={`seg seg-${light}`} style={{ '--i': i }} pathLength="1" d={`M${at(i * each + gap)}A62 62 0 ${each - 2 * gap > 180 ? 1 : 0} 1 ${at((i + 1) * each - gap)}`} />
      ))}
      <text className="ring-num" textAnchor="middle" y="9">{lit.filter((l) => l === 'red').length}</text>
      <text className="ring-word" textAnchor="middle" y="27">of {lit.length}</text>
    </svg>
  )
}

export function Spark({ values }) {
  const list = values.filter(has)
  if (list.length < 2) return null
  const low = Math.min(...list)
  const span = Math.max(...list) - low || 1
  const d = list.map((v, i) => `${i ? 'L' : 'M'}${(2 + (166 * i) / (list.length - 1)).toFixed(1)} ${(51.5 - (44.5 * (v - low)) / span).toFixed(1)}`).join('')
  return <svg className="spark" viewBox="0 0 170 62" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d={d} /></svg>
}

const Art = ({ left = 0, children }) => <svg className="art" viewBox={`${left} 0 150 42`} preserveAspectRatio="xMinYMid meet" aria-hidden="true" focusable="false">{children}</svg>

export function MonthsArt({ months, forecast, light }) {
  const last = months.length - 1
  const top = Math.max(1, forecast || 0, ...months.map((m) => m.invoiced || 0))
  const h = (v) => Math.max(0, ((v || 0) / top) * 28.6)
  return (
    <Art>
      {months.map((m, i) => (
        <g key={m.month}>
          {i === last && has(forecast) && <rect className="a-ghost" x={31.7 * i + 0.7} y={29 - h(forecast)} width="21.6" height={Math.max(0, h(forecast) - 0.7)} rx="3" />}
          <rect className={`${i === last ? 'a-hot' : 'a-dim'} grow`} style={{ '--i': i, fill: i === last ? TONE[light] : undefined }} x={31.7 * i} y={29 - h(m.invoiced)} width="23" height={h(m.invoiced)} rx="3" />
        </g>
      ))}
      <text className="a-txt" x="0" y="42.5">{monthShort(months[0].month)}</text>
      <text className="a-txt" x="150" y="42.5" textAnchor="end">{monthShort(months[last].month)}</text>
    </Art>
  )
}

export function GaugeArt({ value, limit, light }) {
  const at = (pct, r) => { const a = (Math.PI * Math.min(100, Math.max(0, pct))) / 100; return [(48 - r * Math.cos(a)).toFixed(2), (42 - r * Math.sin(a)).toFixed(2)] }
  const [x1, y1] = at(limit, 28)
  const [x2, y2] = at(limit, 42)
  return (
    <Art left={8}>
      <path className="g-track" d="M13 42A35 35 0 0 1 83 42" />
      {has(value) && value > 0 && <path className="g-fill" style={{ stroke: TONE[light] }} pathLength="1" d={`M13 42A35 35 0 0 1 ${at(value, 35).join(' ')}`} />}
      <line className="g-limit" x1={x1} y1={y1} x2={x2} y2={y2} />
      <text className="a-txt" x="94" y="26">Limit</text>
      <text className="a-txt" x="94" y="40">{limit}%</text>
    </Art>
  )
}

export function DotsArt({ hot, total, light }) {
  const columns = Math.max(1, Math.ceil(total / 5))
  const gap = Math.min(14.2, 142 / Math.max(1, columns - 1))
  return (
    <Art>
      {Array.from({ length: total }, (_, i) => (
        <circle key={i} className={`${i < hot ? 'a-hot' : 'a-dim'} pop`} style={{ '--i': i, fill: i < hot ? TONE[light] : undefined }} cx={(4 + gap * Math.floor(i / 5)).toFixed(1)} cy={4 + 8.5 * (i % 5)} r={Math.min(3.4, gap / 2.4)} />
      ))}
    </Art>
  )
}
