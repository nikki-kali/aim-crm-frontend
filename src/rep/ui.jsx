// Small shared pieces for the sales rep app's screens.
// Colours and shapes live in rep.css (the Leadership Dashboard's look).

export const money = (n) =>
  n === null || n === undefined ? '—' : `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })}`

export function Card({ children, className = '' }) {
  return <div className={`r-card p-4 ${className}`}>{children}</div>
}

export function Loading() {
  return (
    <div className="py-10 flex justify-center">
      <div role="status" aria-label="Loading" className="w-7 h-7 border-2 border-[color:var(--r-fill)] border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null
  return (
    <div role="alert" className="r-note tone-red">
      {error.message || String(error)}
      {onRetry && <button onClick={onRetry} className="ml-2 underline font-medium">Try again</button>}
    </div>
  )
}

export function PageTitle({ children, right }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h1 className="r-title">{children}</h1>
      {right}
    </div>
  )
}

export function Field({ label, children, required }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium r-soft mb-1">{label}{required && <span className="r-red"> *</span>}</span>
      {children}
    </label>
  )
}

export const inputClass = 'r-input'

export function PrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      {...props}
      className={`w-full r-btn ${className}`}
    >
      {children}
    </button>
  )
}

export function SecondaryButton({ children, className = '', ...props }) {
  return (
    <button
      {...props}
      className={`r-btn2 px-4 ${className}`}
    >
      {children}
    </button>
  )
}

export function ProgressBar({ pct }) {
  return (
    <div className="r-lane" aria-hidden="true">
      <i style={{ width: `${Math.max(0, Math.min(100, pct || 0))}%` }} />
    </div>
  )
}

const STATUS_TONES = {
  Lead: 'tone-plain',
  Contacted: 'tone-blue',
  Proposal: 'tone-blue',
  Pending: 'tone-amber',
  Won: 'tone-green',
  Lost: 'tone-red',
}

export function StatusPill({ status, display }) {
  const waiting = display && display !== status
  return (
    <span className={`r-pill ${waiting ? 'tone-amber' : STATUS_TONES[status] || 'tone-plain'}`}>
      {display || status}
    </span>
  )
}
