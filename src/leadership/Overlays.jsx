// The menu sheet and the short tour, both real dialogs so the page behind is
// out of reach while one is open.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { play, SOUNDS } from './device'

const LeadIcon = () => <svg className="vi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 20v-6M12 20V9M19 20V4" /></svg>
const RepIcon = () => <svg className="vi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c1-4.5 4-6.5 7.5-6.5s6.5 2 7.5 6.5" /></svg>
const CrmIcon = () => <svg className="vi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg>
export const VIEWS = [['lead', 'Leadership', LeadIcon], ['rep', 'Sales rep', RepIcon], ['crm', 'CRM', CrmIcon]]

export function Menu({ name, views, onView, onTour, onSignOut, onClose }) {
  const ref = useRef(null)
  const title = useRef(null)
  useEffect(() => { ref.current.showModal(); title.current.focus() }, [])
  const shut = () => { play(SOUNDS.back); ref.current.close() }
  // Tapping above the sheet closes it.
  const outside = (e) => { if (e.target === ref.current && e.clientY < ref.current.getBoundingClientRect().top) shut() }
  return (
    <dialog className="sheet" ref={ref} aria-labelledby="lp-menu-name" onClose={onClose} onClick={outside}>
      <div className="sheet-top">
        <h2 id="lp-menu-name" tabIndex={-1} ref={title}>{name}</h2>
        <button type="button" className="shut" aria-label="Close" onClick={shut}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      </div>
      {views.length > 1 && (
        <div data-multi="">
          <h3 className="sheet-label" id="lp-cv">Change view</h3>
          <ul className="picks" aria-labelledby="lp-cv">
            {VIEWS.filter(([key]) => views.includes(key)).map(([key, label, Icon]) => (
              <li key={key}><button type="button" className="pick" aria-pressed={key === 'lead'} onClick={() => (key === 'lead' ? shut() : onView(key))}><Icon /><span className="pick-name">{label}</span><svg className="ok" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></button></li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" className="row" onClick={() => { play(SOUNDS.slide); ref.current.close(); onTour() }}>Take the tour</button>
      <button type="button" className="row" onClick={() => { play(SOUNDS.back); onSignOut() }}>Sign out</button>
    </dialog>
  )
}

const stopsFor = (name, twoViews) => [
  { name: `Welcome, ${name}`, text: 'Want a quick look around?', next: 'Show me' },
  { q: '.btn-scorecard', name: 'Scorecard', text: 'Each light shows how a number is doing: needs attention, slipping or on target.' },
  { q: '.btn-today', name: 'Today', text: "The latest day's numbers, against last month." },
  { q: '[data-tile="sales"]', name: 'Four more sections', text: 'Tap one to open it. The Goal arrow shows which way is better.' },
  { q: '[data-menu]', name: 'Your menu', text: twoViews ? 'Change view, take this tour again or sign out.' : 'Take this tour again or sign out.' },
  { q: '.mode', name: 'Dark or light', text: 'Switch any time. Sound is next to it.', next: 'Done' },
]

export function Tour({ root, name, twoViews, from = 0, onClose }) {
  const stops = stopsFor(name, twoViews)
  const [at, setAt] = useState(from)
  const [place, setPlace] = useState(null)
  const dialog = useRef(null)
  const tip = useRef(null)
  const title = useRef(null)
  const stop = stops[at]

  useEffect(() => { if (!dialog.current.open) dialog.current.showModal() }, [])
  useLayoutEffect(() => {
    const aim = () => {
      const tall = tip.current.offsetHeight
      const target = stop.q && root.current?.querySelector(stop.q)
      if (!target) { setPlace({ spot: { left: '50%', top: -40, width: 0, height: 0 }, tip: { top: Math.max(16, (innerHeight - tall) / 2) } }); return }
      target.scrollIntoView({ block: 'center', behavior: 'instant' })
      const r = target.getBoundingClientRect()
      const below = r.bottom + 22
      setPlace({
        spot: { left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12 },
        tip: { top: Math.max(12, below + tall < innerHeight ? below : r.top - 22 - tall) },
      })
    }
    // Wait for showModal on the first stop: a closed dialog has no size.
    const frame = requestAnimationFrame(() => { aim(); title.current?.focus({ preventScroll: true }) })
    window.addEventListener('resize', aim)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', aim) }
  }, [at]) // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => { play(SOUNDS.tick); if (at + 1 < stops.length) setAt(at + 1); else dialog.current.close() }
  return (
    <dialog className="tour" ref={dialog} aria-labelledby="lp-tour-name" onClose={onClose}>
      <div className="tour-spot" style={place?.spot} />
      <div className="tour-tip" ref={tip} style={place ? place.tip : { visibility: 'hidden' }}>
        <p className="tour-n">{at ? `${at} of ${stops.length - 1}` : ''}</p>
        <h2 id="lp-tour-name" tabIndex={-1} ref={title}>{stop.name}</h2>
        <p className="tour-text">{stop.text}</p>
        <div className="tour-go">
          {at < stops.length - 1 ? <button type="button" className="tour-skip" onClick={() => { play(SOUNDS.back); dialog.current.close() }}>Skip</button> : <span />}
          <button type="button" className="tour-next" onClick={next}>{stop.next || 'Next'}</button>
        </div>
      </div>
    </dialog>
  )
}
