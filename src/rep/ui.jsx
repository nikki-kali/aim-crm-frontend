// Small shared pieces for the sales rep app's screens.
export const TEAL = '#06babe'
export const NAVY = '#207290'

export const money = (n) =>
  n === null || n === undefined ? '—' : `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export function Card({ children, className = '' }) {
  return <div className={`bg-white rounded-2xl border border-slate-200 p-4 ${className}`}>{children}</div>
}

export function Loading() {
  return (
    <div className="py-10 flex justify-center">
      <div className="w-7 h-7 border-2 border-[#06babe] border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null
  return (
    <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm p-3">
      {error.message || String(error)}
      {onRetry && <button onClick={onRetry} className="ml-2 underline font-medium">Try again</button>}
    </div>
  )
}

export function PageTitle({ children, right }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h1 className="text-lg font-bold text-slate-800">{children}</h1>
      {right}
    </div>
  )
}

export function Field({ label, children, required }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-500 mb-1">{label}{required && <span className="text-red-500"> *</span>}</span>
      {children}
    </label>
  )
}

export const inputClass = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#06babe]/40 focus:border-[#06babe]'

export function PrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      {...props}
      className={`w-full rounded-xl bg-[#06babe] text-white font-semibold py-3 active:scale-[0.99] disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  )
}

export function SecondaryButton({ children, className = '', ...props }) {
  return (
    <button
      {...props}
      className={`rounded-xl border border-[#207290] text-[#207290] font-semibold py-2.5 px-4 active:scale-[0.99] disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  )
}

export function ProgressBar({ pct }) {
  return (
    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
      <div className="h-full rounded-full bg-[#06babe]" style={{ width: `${Math.max(0, Math.min(100, pct || 0))}%` }} />
    </div>
  )
}

const STATUS_STYLES = {
  Lead: 'bg-slate-100 text-slate-700',
  Contacted: 'bg-sky-100 text-sky-800',
  Proposal: 'bg-indigo-100 text-indigo-800',
  Pending: 'bg-amber-100 text-amber-800',
  Won: 'bg-emerald-100 text-emerald-800',
  Lost: 'bg-rose-100 text-rose-700',
}

export function StatusPill({ status, display }) {
  const waiting = display && display !== status
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${waiting ? 'bg-amber-50 text-amber-800 border border-amber-200' : STATUS_STYLES[status] || STATUS_STYLES.Lead}`}>
      {display || status}
    </span>
  )
}
