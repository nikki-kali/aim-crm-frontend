import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ScanFace } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { SIGNIN_NOTICE_KEY } from '../lib/api'
import {
  passkeySupported, passkeyReadyHere, passkeyReadyFor, markAsked, justSignedOut, turnOnPasskey, cancelledByUser,
} from '../lib/passkeys'
import { homePathFor } from '../leadership/access'
import { useLocation, useNavigate } from 'react-router-dom'

const ORBS = [
  { size: 520, top: '-10%', left: '-10%', x: [0, 40, 0], y: [0, 30, 0], dur: 12, color: '#06babe', opacity: 0.18 },
  { size: 400, top: '50%',  left: '60%',  x: [0, -35, 0], y: [0, -40, 0], dur: 15, color: '#207290', opacity: 0.14 },
  { size: 300, top: '70%',  left: '5%',   x: [0, 25, 0], y: [0, -20, 0], dur: 10, color: '#06babe', opacity: 0.10 },
  { size: 250, top: '15%',  left: '70%',  x: [0, -20, 0], y: [0, 30, 0], dur: 9,  color: '#0891b2', opacity: 0.12 },
]

const LAST_EMAIL_KEY = 'crm_last_email'

export default function Login() {
  const { signIn, signInWithPasskey } = useAuth()
  const navigate = useNavigate()
  const passwordSet = useLocation().state?.passwordSet === true
  // The last email used with "Keep me signed in" is filled in for next time,
  // so signing in again only needs the password (or the phone's saved one).
  const [email, setEmail] = useState(() => {
    try { return localStorage.getItem(LAST_EMAIL_KEY) || '' } catch { return '' }
  })
  const [remember, setRemember] = useState(true)
  const [password, setPassword] = useState('')
  const [error, setError] = useState(() => {
    try {
      const note = sessionStorage.getItem(SIGNIN_NOTICE_KEY)
      if (note) sessionStorage.removeItem(SIGNIN_NOTICE_KEY)
      return note || ''
    } catch { return '' }
  })
  const [loading, setLoading] = useState(false)
  // Face ID / fingerprint: the button shows once it's been turned on here.
  const [bioSupported, setBioSupported] = useState(false)
  const [bioReady, setBioReady] = useState(passkeyReadyHere)
  const [bioBusy, setBioBusy] = useState(false)
  // After a password sign-in on a phone that can do it, offer to turn it on.
  const [offerFor, setOfferFor] = useState(null)
  const [offerError, setOfferError] = useState('')
  // The password just typed covers one try, for a minute. After that it is
  // asked for again, in case someone else is holding the phone by then.
  const [offerAsks, setOfferAsks] = useState(false)
  useEffect(() => {
    if (!offerFor) return
    const timer = setTimeout(() => { setPassword(''); setOfferAsks(true) }, 60 * 1000)
    return () => clearTimeout(timer)
  }, [offerFor])


  const home = (u) => navigate(homePathFor(u))

  // automatic: the page asked by itself, so keep any note already showing (such
  // as "your sign-in has expired") and don't report a passing problem.
  const handleBiometric = async ({ automatic = false } = {}) => {
    if (!automatic) setError('')
    setBioBusy(true)
    const { error, user } = await signInWithPasskey()
    setBioBusy(false)
    if (error) {
      setBioReady(passkeyReadyHere())
      if (!cancelledByUser(error) && (!automatic || error.status === 401)) {
        setError(error.message === 'This account is switched off'
          ? 'This account is switched off. Please contact the office.'
          : (error.message || 'Quick sign-in failed. Please use your password.'))
      }
      return
    }
    home(user)
  }

  // Face ID / fingerprint comes first: ask for it as the page opens. If the
  // phone won't allow that without a tap, or the person closes it, the button
  // and the password are still there.
  const autoAsked = useRef(false)
  useEffect(() => {
    passkeySupported().then((ok) => {
      setBioSupported(ok)
      if (ok && !autoAsked.current && passkeyReadyHere() && !justSignedOut()) {
        autoAsked.current = true
        handleBiometric({ automatic: true })
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleTurnOn = async (e) => {
    e.preventDefault()
    setOfferError('')
    setBioBusy(true)
    const typed = password
    setPassword('')
    setOfferAsks(true)
    try {
      await turnOnPasskey(offerFor.id, typed)
      home(offerFor)
    } catch (err) {
      setBioBusy(false)
      if (!cancelledByUser(err)) setOfferError(err?.message || 'Could not turn on quick sign-in.')
    }
  }

  const handleNotNow = () => {
    markAsked()
    home(offerFor)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error, user } = await signIn(email, password, remember)
    setLoading(false)
    if (error) {
      setError(error.message)
    } else {
      try {
        if (remember) localStorage.setItem(LAST_EMAIL_KEY, email.trim())
        else localStorage.removeItem(LAST_EMAIL_KEY)
      } catch {}
      if (bioSupported && user?.id && !passkeyReadyFor(user.id)) {
        setOfferFor(user)
        return
      }
      home(user)
    }
  }

  return (
    <div className="relative min-h-screen bg-[#f0fbfc] flex items-center justify-center p-4 overflow-hidden">

      {/* Animated gradient orbs */}
      {ORBS.map((orb, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full pointer-events-none"
          style={{
            width: orb.size,
            height: orb.size,
            top: orb.top,
            left: orb.left,
            background: orb.color,
            opacity: orb.opacity,
            filter: 'blur(80px)',
          }}
          animate={{ x: orb.x, y: orb.y }}
          transition={{ duration: orb.dur, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        />
      ))}

      {/* Subtle grid overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(rgba(6,186,190,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(6,186,190,0.04) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative w-full max-w-sm z-10">
        {/* Logos */}
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <div className="flex items-center justify-center gap-6 mb-4">
            <img src="/logo.png" alt="Aim Dental Laboratory" className="h-10 w-auto drop-shadow-sm" />
            <div className="w-px h-8 bg-gray-300" />
            <img src="/kh-logo.png" alt="Kings Highway Dental Laboratory" className="h-10 w-auto drop-shadow-sm" />
          </div>
          <p className="text-sm text-gray-500 font-medium tracking-wide">CRM Portal</p>
        </motion.div>

        {/* Card */}
        <motion.div
          className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/60 p-6"
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.1 }}
        >
          {offerFor ? (
            <form onSubmit={handleTurnOn} className="text-center space-y-4">
              <div className="mx-auto w-14 h-14 rounded-full bg-[#06babe]/10 flex items-center justify-center">
                <ScanFace className="w-7 h-7 text-[#207290]" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-800">Sign in faster next time?</h2>
                <p className="text-sm text-gray-500 mt-1">
                  Use Face ID or your fingerprint instead of typing your password on this device.
                </p>
              </div>
              {offerError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{offerError}</p>
              )}
              {offerAsks && !bioBusy && (
                <div className="text-left">
                  <input type="text" name="email" autoComplete="username" value={offerFor.email || ''} readOnly hidden />
                  <label htmlFor="offer-password" className="label">Enter your CRM password to confirm it is you</label>
                  <input
                    id="offer-password" type="password" name="password" autoComplete="current-password"
                    className="input" value={password} onChange={e => setPassword(e.target.value)} required
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={bioBusy}
                className="w-full btn-primary py-2.5 disabled:opacity-50"
              >
                {bioBusy ? 'Setting up...' : 'Turn on'}
              </button>
              <button
                type="button"
                onClick={handleNotNow}
                disabled={bioBusy}
                className="w-full text-sm text-gray-500 hover:text-gray-700 py-1"
              >
                Not now
              </button>
            </form>
          ) : (
          <>
          {bioSupported && bioReady && (
            <div className="mb-4">
              <button
                type="button"
                onClick={() => handleBiometric()}
                disabled={bioBusy || loading}
                className="w-full btn-primary py-3 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <ScanFace className="w-5 h-5" />
                {bioBusy ? 'Checking...' : 'Sign in with Face ID or fingerprint'}
              </button>
              <div className="flex items-center gap-3 mt-4 text-xs text-gray-400">
                <div className="flex-1 h-px bg-gray-200" />
                or use your password
                <div className="flex-1 h-px bg-gray-200" />
              </div>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            {passwordSet && !error && (
              <p role="status" className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">Your password is saved. Sign in with it now.</p>
            )}
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                name="email"
                autoComplete="username"
                className="input"
                placeholder="you@aimdentallab.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-600 select-none cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={e => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 accent-[#06babe]"
              />
              Keep me signed in on this device for 30 days
            </label>
            {error && (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2"
              >
                {error}
              </motion.p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
          </>
          )}
        </motion.div>

        <motion.p
          className="text-center text-xs text-gray-400 mt-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          Contact your admin to get access
        </motion.p>
      </div>
    </div>
  )
}
