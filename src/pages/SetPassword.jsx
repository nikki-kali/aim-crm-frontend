import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../lib/api'

const MIN = 10

// Opened from a one-time link made on the Users page. The link's secret is
// after the # in the address, which browsers never send to a server.
export default function SetPassword() {
  const navigate = useNavigate()
  const [token] = useState(() => window.location.hash.slice(1))
  const [person, setPerson] = useState(null)
  const [problem, setProblem] = useState('')
  const [canRetry, setCanRetry] = useState(false)
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const check = () => {
    setProblem('')
    api.postPublic('/api/auth/setup-password/check', { token }).then(setPerson).catch((err) => {
      setCanRetry(err.status !== 410)
      setProblem(err.status === 410 || err.status === 429 ? err.message : 'Could not open the link. Check your connection, then try again.')
    })
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(check, [token])

  const save = async (e) => {
    e.preventDefault()
    if (password.length < MIN) return setError(`Use at least ${MIN} characters.`)
    if (password !== again) return setError('The two passwords do not match.')
    setError('')
    setBusy(true)
    try {
      const { email } = await api.postPublic('/api/auth/setup-password', { token, password })
      // The sign-in page fills this in.
      try { localStorage.setItem('crm_last_email', email) } catch { /* they can type it */ }
      navigate('/login', { replace: true, state: { passwordSet: true } })
    } catch (err) {
      setBusy(false)
      if (err.status === 410) { setPerson(null); setCanRetry(false); setProblem(err.message) } else setError(err.status ? err.message : 'Could not save. Check your connection, then try again.')
    }
  }

  return (
    <div className="min-h-screen bg-[#f0fbfc] flex items-center justify-center p-4" style={{ colorScheme: 'light' }}>
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-6 mb-8">
          <img src="/logo.png" alt="Aim Dental Laboratory" className="h-10 w-auto" />
          <div className="w-px h-8 bg-gray-300" />
          <img src="/kh-logo.png" alt="Kings Highway Dental Laboratory" className="h-10 w-auto" />
        </div>
        <div className="bg-white rounded-2xl shadow-xl p-6">
          {problem ? (
            <div role="alert" className="text-center space-y-4">
              <h1 className="text-lg font-semibold text-gray-800">This link did not work</h1>
              <p className="text-sm text-gray-600">{problem}</p>
              {canRetry && <button type="button" onClick={check} className="w-full btn-primary justify-center py-2.5">Try again</button>}
              <Link to="/login" className="block text-sm font-semibold text-[#207290] py-2">Go to sign in</Link>
            </div>
          ) : !person ? (
            <p role="status" className="text-center text-sm text-gray-600 py-6">Opening your link...</p>
          ) : (
            <form onSubmit={save} className="space-y-4">
              <div>
                <h1 className="text-lg font-semibold text-gray-800">Choose your password</h1>
                <p className="text-sm text-gray-600 mt-1">{person.name ? `${person.name}, you` : 'You'} will sign in with <b className="break-words">{person.email}</b></p>
              </div>
              <input type="text" name="email" autoComplete="username" value={person.email} readOnly hidden />
              <div>
                <label className="label" htmlFor="new-password">New password</label>
                <input id="new-password" type={show ? 'text' : 'password'} autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="password-rule" required />
                <p id="password-rule" className="text-xs text-gray-600 mt-1">At least {MIN} characters</p>
              </div>
              <div>
                <label className="label" htmlFor="again">Type it again</label>
                <input id="again" type={show ? 'text' : 'password'} autoComplete="new-password" className="input" value={again} onChange={(e) => setAgain(e.target.value)} required />
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer min-h-[32px]">
                <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-4 w-4 accent-[#06babe]" /> Show password
              </label>
              {error && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}
              <button type="submit" disabled={busy} className="w-full btn-primary justify-center py-2.5 disabled:opacity-50">{busy ? 'Saving...' : 'Save password'}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
