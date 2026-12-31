import { createContext, useContext, useEffect, useState } from 'react'
import api from '../lib/api'
import { passkeySignIn, noteSignedOut, syncPasskeys } from '../lib/passkeys'

const AuthContext = createContext({})

function decodeToken(token) {
  try {
    return JSON.parse(atob(token.split('.')[1]))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const init = async () => {
      const token = api.getToken()
      if (token) {
        const payload = decodeToken(token)
        if (payload && payload.exp * 1000 > Date.now()) {
          setUser(payload)
          try {
            const { user: full, passkeyIds } = await api.get('/api/auth/me')
            syncPasskeys(full.id, passkeyIds)
            setUser(full)
          } catch {}
        } else {
          api.clearToken()
        }
      }
      setLoading(false)
    }
    init()
  }, [])

  // The app often stays open on a phone for days. When it comes back to the
  // front after the sign-in has run out, go straight to the sign-in page
  // rather than letting the next save fail.
  useEffect(() => {
    if (!user) return
    const check = () => {
      if (document.visibilityState === 'visible' && api.tokenExpired()) api.sendToLogin()
    }
    check()
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    const timer = setInterval(check, 60 * 1000)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      clearInterval(timer)
    }
  }, [user])

  const signIn = async (email, password, remember = false) => {
    try {
      const { token, user: userData, passkeyIds } = await api.post('/api/auth/login', { email, password, remember })
      syncPasskeys(userData.id, passkeyIds)
      api.setToken(token)
      setUser(userData)
      try {
        const { user: full } = await api.get('/api/auth/me')
        setUser(full)
      } catch {}
      return { error: null, user: userData }
    } catch (err) {
      return { error: { message: err.message || 'Invalid email or password' } }
    }
  }

  // Face ID / fingerprint sign-in (lib/passkeys.js).
  const signInWithPasskey = async () => {
    try {
      const { token, user: userData } = await passkeySignIn()
      api.setToken(token)
      setUser(userData)
      try {
        const { user: full } = await api.get('/api/auth/me')
        setUser(full)
      } catch {}
      return { error: null, user: userData }
    } catch (err) {
      return { error: err }
    }
  }

  const signOut = () => {
    api.clearToken()
    // Drop any half-typed rep lead so the next person on this phone can't see it.
    try {
      Object.keys(localStorage).filter((k) => k.startsWith('rep_add_lead_draft')).forEach((k) => localStorage.removeItem(k))
      localStorage.removeItem('crm_last_email')
      localStorage.removeItem('aim-view') // leadership or sales rep view: asked again next time
    } catch {}
    noteSignedOut()
    setUser(null)
  }

  const refreshUser = async () => {
    try {
      const { user: full } = await api.get('/api/auth/me')
      setUser(full)
    } catch {}
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signInWithPasskey, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
