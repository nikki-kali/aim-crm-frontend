// Numbers and dates as the portal shows them. A missing figure is "N/A",
// never zero. Days are plain "2026-12-24" text: no time zones to slip on.
export const NA = 'N/A'
export const has = (v) => v !== null && v !== undefined && !Number.isNaN(v)

const fixed = (v, places) => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places })
const isZero = (v, places) => Number(Math.abs(v).toFixed(places)) === 0
const minus = (v, places) => (v < 0 && !isZero(v, places) ? '−' : '')

export const num = (v, places = 0) => (has(v) ? minus(v, places) + fixed(v, places) : NA)
export const money = (v) => (has(v) ? `${minus(v, 0)}$${fixed(v, 0)}` : NA)
export const moneyK = (v) => (has(v) ? (Math.abs(v) < 1000 ? money(v) : `${minus(v, 0)}$${fixed(v / 1000, 1)}k`) : NA)
export const percent = (v, places = 1) => (has(v) ? `${num(v, places)}%` : NA)
export const change = (v) => (has(v) ? `${isZero(v, 1) ? '' : v < 0 ? '−' : '+'}${fixed(v, 1)}%` : NA)
export const count = (n, one, many = `${one}s`) => (has(n) ? `${num(n)} ${n === 1 ? one : many}` : NA)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const monthName = (m) => MONTHS[Number(m.slice(5, 7)) - 1]
export const monthShort = (m) => monthName(m).slice(0, 3)
export const dayNumber = (d) => Number(d.slice(8, 10))
export const dayShort = (d) => `${monthShort(d)} ${dayNumber(d)}`
export const dayLong = (d) => `${monthName(d)} ${dayNumber(d)}`
export const weekday = (d) => WEEKDAYS[new Date(`${d}T00:00:00Z`).getUTCDay()]
export const ordinal = (n) => {
  const tens = n % 100
  const end = tens > 10 && tens < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'
  return `${n}${end}`
}

// Today's date at the lab.
export const labToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

// Weekdays after the figures' day and before today. The figures arrive the
// morning after, so one or two is normal around a holiday; more is worth saying.
export function weekdaysBehind(asOf, today = labToday()) {
  let n = 0
  for (let t = Date.parse(`${asOf}T00:00:00Z`) + 86400000; t < Date.parse(`${today}T00:00:00Z`); t += 86400000) {
    const w = new Date(t).getUTCDay()
    if (w !== 0 && w !== 6) n++
  }
  return n
}
