// The Leadership Portal: company figures for the people the server allows
// (access.js). It has its own look, all under the .lp class.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { VIEW_PATHS, viewsFor } from './access'
import { markTourSeen, motionOn, play, savedMode, saveMode, saveView, setSound, soundOn, SOUNDS, tourSeen } from './device'
import { dayShort } from './format'
import { Menu, Tour, VIEWS } from './Overlays'
import Home from './Home'
import Section from './Sections'
import Today from './Today'
import './leadership.css'

const TITLES = { today: 'Today', scorecard: 'Scorecard', sales: 'Sales', production: 'Production', cash: 'Cash', doctors: 'Doctors & Reps' }
const APP_NAME = 'Leadership Dashboard'
const STALE_MS = 10 * 60 * 1000

// The figures, asked for again when the app comes back to the front later on.
function useSummary(skip) {
  const [state, setState] = useState({ loading: true, summary: null, error: null })
  const at = useRef(0)
  const load = useCallback(async (quiet) => {
    if (!quiet) setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const summary = await api.get('/api/leadership/summary')
      at.current = Date.now()
      setState({ loading: false, summary, error: null })
    } catch (error) {
      // A quiet refresh that fails keeps the figures on screen, which carry
      // their own date. Losing access does not.
      setState((s) => (quiet && s.summary && error.status !== 403 ? s : { loading: false, summary: null, error }))
    }
  }, [])
  useEffect(() => {
    if (skip) return undefined
    load(false)
    const check = () => { if (!document.hidden && at.current && Date.now() - at.current > STALE_MS) load(true) }
    document.addEventListener('visibilitychange', check)
    const timer = setInterval(check, 60 * 1000)
    return () => { document.removeEventListener('visibilitychange', check); clearInterval(timer) }
  }, [skip, load])
  return { ...state, retry: () => load(false) }
}

// While the portal is open the browser's own bars match it, and adding it to a
// phone's home screen saves it under its own name.
function useAppIdentity(mode, title) {
  useEffect(() => {
    const color = mode === 'light' ? '#d3f6f7' : '#061923'
    const undo = []
    const swap = (selector, attribute, value) => {
      const el = document.querySelector(selector)
      if (!el) return
      const before = el.getAttribute(attribute)
      el.setAttribute(attribute, value)
      undo.push(() => el.setAttribute(attribute, before))
    }
    swap('meta[name="theme-color"]', 'content', color)
    swap('meta[name="apple-mobile-web-app-title"]', 'content', APP_NAME)
    swap('link[rel="manifest"]', 'href', '/leadership.webmanifest')
    const page = document.documentElement.style
    const before = page.background
    page.background = color
    return () => { undo.forEach((f) => f()); page.background = before }
  }, [mode])
  useEffect(() => {
    const before = document.title
    document.title = title ? `${title} - ${APP_NAME}` : APP_NAME
    return () => { document.title = before }
  }, [title])
}

function Bar({ section, stamp, mode, onMode, sound, onSound }) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const leaving = useRef(false)
  const back = () => {
    if (leaving.current) return
    leaving.current = true
    play(SOUNDS.back)
    if (state?.fromHome) navigate(-1)
    else navigate('/leadership', { replace: true })
  }
  return (
    <header className="bar-top">
      {section
        ? <><button type="button" className="back" aria-label="Back to all sections" onClick={back}><svg className="back-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" /></svg></button><h1 className="screen-title" tabIndex={-1}>{TITLES[section]}</h1></>
        : <img className="logo" src="/logo.png" alt="AIM Dental Laboratory" />}
      <p className="stamp">{stamp && <><span>As of {stamp}</span>{!section && <> <span>AIM and KH together</span></>}</>}</p>
      <button type="button" className="mode" aria-pressed={mode === 'light'} aria-label="Light mode" onClick={onMode}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g className="sun"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4" /></g><path className="moon" d="M19.8 14.2A8 8 0 0 1 9.8 4.2a8 8 0 1 0 10 10z" /></svg>
      </button>
      <button type="button" className="sound" aria-pressed={sound} aria-label="Sound effects" onClick={onSound}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path className="spk" d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" /><path className="wave" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /><path className="off" d="M16 9.5l5 5M21 9.5l-5 5" /></svg>
      </button>
    </header>
  )
}

function Chooser({ name, views, onView }) {
  return (
    <main className="page gate">
      <h1 className="headline" tabIndex={-1}>{name}, which view?</h1>
      <p className="gate-sub">You can change it any time in your menu.</p>
      <ul className="picks big">
        {VIEWS.filter(([key]) => views.includes(key)).map(([key, label, Icon]) => (
          <li key={key}><button type="button" className="pick" onClick={() => onView(key)}><Icon /><span className="pick-name">{label}</span><svg className="go" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7" /></svg></button></li>
        ))}
      </ul>
    </main>
  )
}

function Problem({ error, onRetry, onSignOut }) {
  const [title, text] = error.status === 403
    ? ['Not open yet', 'These numbers are not open to this account.']
    : error.status === 404
      ? ['No numbers yet', 'They arrive in the morning on working days.']
      : ['The numbers did not load', 'Check your connection, then try again.']
  return (
    <main className="wait" role="alert">
      <h1 className="headline" tabIndex={-1}>{title}</h1>
      <p>{text}</p>
      {error.status !== 403 && <button type="button" className="again" onClick={onRetry}>Try again</button>}
      <button type="button" className="quiet-link" onClick={onSignOut}>Sign out</button>
    </main>
  )
}

// Which window the address asks for: '' is the opening screen.
const keyOf = (pathname) => pathname.replace(/^\/leadership\/?/, '').replace(/\/$/, '')

export default function LeadershipApp() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const wanted = keyOf(pathname)
  const views = viewsFor(user)
  const twoViews = views.length > 1
  const choosing = wanted === 'view' && twoViews
  const name = (user?.name || 'there').trim().split(/\s+/)[0]

  const root = useRef(null)
  const [mode, setMode] = useState(savedMode)
  const [sound, setSoundState] = useState(soundOn)
  const [first, setFirst] = useState(true)
  const [motion] = useState(motionOn)
  const [menu, setMenu] = useState(false)
  const [tour, setTour] = useState(null) // the stop to start from
  const { loading, summary, error, retry } = useSummary(choosing)

  // What is on screen follows the address one step behind, so the tapped tile
  // can grow into its window and shrink back into place.
  const [shown, setShown] = useState(wanted)
  const target = useRef(wanted)
  useLayoutEffect(() => {
    if (wanted === target.current) return
    const from = target.current
    target.current = wanted
    const swap = () => flushSync(() => setShown(target.current))
    const section = (key) => key in TITLES
    const arrive = () => {
      window.scrollTo(0, 0)
      // Back returns to the tile that was opened, so keyboard and screen
      // reader users keep their place.
      const tile = wanted === '' && root.current?.querySelector(`[data-tile="${from}"]`)
      if (tile) tile.focus()
      else root.current?.querySelector('h1')?.focus({ preventScroll: true })
    }
    const el = root.current
    const animate = motion && document.startViewTransition && !document.hidden && el?.querySelector('.menu,[data-win]') && (section(from) || section(wanted))
    if (!animate) { queueMicrotask(() => { swap(); arrive() }); return }
    const part = (key, other) => el.querySelector(key === '' ? `[data-tile="${other}"]` : '[data-win]')
    const a = part(from, wanted)
    let b = null
    if (a) a.style.viewTransitionName = 'lp-win'
    const run = document.startViewTransition(() => {
      if (a) a.style.viewTransitionName = ''
      // A quick second tap may have moved on already: show the newest.
      flushSync(() => setShown(target.current))
      arrive()
      b = part(target.current, from)
      if (b) b.style.viewTransitionName = 'lp-win'
    })
    const settle = () => { if (b) b.style.viewTransitionName = '' }
    run.ready.catch(() => {})
    run.updateCallbackDone.catch(() => {})
    run.finished.then(settle, settle)
  }, [wanted, motion])

  useEffect(() => { const t = setTimeout(() => setFirst(false), 3400); return () => clearTimeout(t) }, [])
  // The tour is offered once to each person, on the opening screen.
  const ready = !!summary && shown === ''
  useEffect(() => { if (ready && !tourSeen(user.id)) setTour(0) }, [ready, user.id])

  const section = shown in TITLES ? shown : ''
  useAppIdentity(mode, choosing ? 'Choose a view' : TITLES[section])

  if (wanted !== '' && !(wanted in TITLES) && !choosing) return <Navigate to="/leadership" replace />

  const leave = () => { signOut(); navigate('/login', { replace: true }) }
  const chooseView = (view) => { saveView(view); play(SOUNDS.open); navigate(VIEW_PATHS[view], { replace: choosing }) }
  const switchMode = () => { const next = mode === 'light' ? 'dark' : 'light'; setMode(next); saveMode(next); play(SOUNDS.slide) }
  const switchSound = () => { setSound(!sound); setSoundState(!sound); play(SOUNDS.slide) }

  let body
  if (choosing) body = <Chooser name={name} views={views} onView={chooseView} />
  else if (error) body = <Problem error={error} onRetry={retry} onSignOut={leave} />
  else if (loading || !summary) body = <main className="wait" role="status"><span className="wait-dot" aria-hidden="true" /><p>Getting the numbers</p></main>
  else if (section === 'today') body = <Today summary={summary} />
  else if (section) body = <Section name={section} summary={summary} />
  else body = <Home summary={summary} name={name} onMenu={() => { play(SOUNDS.slide); setMenu(true) }} />

  return (
    <div ref={root} className={`lp${motion ? ' motion' : ''}${motion && first ? ' first' : ''}`} data-mode={mode === 'light' ? 'light' : undefined}>
      <div className={`aura${section ? ' quiet' : ''}`} aria-hidden="true"><i className="orb orb-1" /><i className="orb orb-2" /><i className="orb orb-3" /></div>
      <div className="screen" key={section || (choosing ? 'view' : 'home')}>
        <Bar section={section} stamp={!choosing && summary && dayShort(summary.asOf)} mode={mode} onMode={switchMode} sound={sound} onSound={switchSound} />
        {body}
      </div>
      {menu && <Menu name={name} views={views} onView={chooseView} onTour={() => setTour(1)} onSignOut={leave} onClose={() => setMenu(false)} />}
      {tour !== null && ready && <Tour root={root} name={name} twoViews={twoViews} from={tour} onClose={() => { markTourSeen(user.id); setTour(null); window.scrollTo(0, 0); root.current?.querySelector('[data-menu]')?.focus({ preventScroll: true }) }} />}
    </div>
  )
}
