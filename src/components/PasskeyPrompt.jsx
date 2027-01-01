import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ScanFace } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from './Toast'
import {
  passkeySupported, passkeyReadyFor, askedThisSession, markAsked, turnOnPasskey, cancelledByUser,
} from '../lib/passkeys'

// People stay signed in for up to 30 days, so the offer on the sign-in page
// can take weeks to reach them. This shows it once each time the app is
// opened, until Face ID or fingerprint sign-in is on for them on this device.
export default function PasskeyPrompt() {
  const { user, loading } = useAuth()
  const { pathname } = useLocation()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // "Turn on" first asks for the password, then for the face or finger.
  const [asking, setAsking] = useState(false)
  const [password, setPassword] = useState('')
  const field = useRef(null)
  const userId = user?.id

  useEffect(() => { if (asking) field.current?.focus() }, [asking])

  useEffect(() => {
    setOpen(false)
    setAsking(false)
    setPassword('')
    setError('')
    if (loading || !userId || pathname === '/login' || pathname === '/set-password' || passkeyReadyFor(userId) || askedThisSession()) return
    let live = true
    passkeySupported().then((ok) => { if (live && ok) setOpen(true) })
    return () => { live = false }
    // Once per sign-in, not on every page change after that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, loading, pathname === '/login'])

  if (!open) return null

  const finish = () => { setOpen(false); setAsking(false); setPassword(''); setError('') }
  const close = () => { markAsked(); finish() }
  const turnOn = async (e) => {
    e.preventDefault()
    if (!asking) { setAsking(true); return }
    setError('')
    setBusy(true)
    // Good for one try only. Left in the box after a cancelled Face ID, the
    // next person to hold the phone could just tap Continue.
    const typed = password
    setPassword('')
    try {
      await turnOnPasskey(userId, typed)
      finish()
      toast('Face ID or fingerprint sign-in is on', 'success')
    } catch (err) {
      field.current?.focus()
      if (!cancelledByUser(err)) setError(err?.message || 'Could not turn it on. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      aria-label="Face ID or fingerprint sign-in"
      className="fixed above-tabbar md:bottom-6 inset-x-4 md:left-auto md:right-6 md:w-96 z-40 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-card-lg rounded-2xl p-4 text-slate-800 dark:text-slate-100"
    >
      <div className="flex gap-3">
        <ScanFace size={24} aria-hidden="true" className="text-[#207290] dark:text-teal-400 flex-shrink-0" />
        <div>
          <h2 className="text-sm font-semibold">Sign in with Face ID or fingerprint</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">It is quicker and safer than typing your password on this device.</p>
        </div>
      </div>
      <form onSubmit={turnOn}>
      {asking && (
        <div className="mt-3">
          {/* Tells password managers whose password this is. */}
          <input type="text" name="email" autoComplete="username" value={user?.email || ''} readOnly hidden />
          <label htmlFor="passkey-password" className="label">Enter your CRM password to confirm it is you</label>
          <input
            ref={field} id="passkey-password" type="password" name="password" autoComplete="current-password"
            className="input" value={password} onChange={(e) => setPassword(e.target.value)} required
          />
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300 mt-2">{error}</p>}
      <div className="flex gap-2 mt-3">
        <button type="submit" disabled={busy} className="flex-1 min-h-[44px] rounded-xl bg-[#207290] text-white text-sm font-semibold disabled:opacity-60">
          {busy ? 'Setting up...' : asking ? 'Continue' : 'Turn on'}
        </button>
        <button type="button" onClick={close} disabled={busy} className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300">
          Not now
        </button>
      </div>
      </form>
    </section>
  )
}
