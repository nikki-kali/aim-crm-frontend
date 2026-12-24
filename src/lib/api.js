const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function getToken() {
  return localStorage.getItem('crm_token')
}

// A sign-in lasts a limited time (JWT_EXPIRY on the backend, 24h by default).
// When the backend refuses the token, drop it and go back to the sign-in page
// with a short note, instead of leaving every screen stuck on
// "Invalid or expired token".
export const SIGNIN_NOTICE_KEY = 'crm_signin_notice'
let sendingToLogin = false
function sendToLogin(message) {
  if (sendingToLogin) return
  sendingToLogin = true
  localStorage.removeItem('crm_token')
  try { sessionStorage.setItem(SIGNIN_NOTICE_KEY, message || 'Your sign-in has expired. Please sign in again.') } catch {}
  if (window.location.pathname !== '/login') window.location.assign('/login')
}

// True when a token is missing or past its expiry time.
export function tokenExpired(token = getToken()) {
  if (!token) return true
  try {
    const { exp } = JSON.parse(atob(token.split('.')[1]))
    return !exp || exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

function handleUnauthorized(res, data, hadToken) {
  if (res.status !== 401 || !hadToken) return
  const msg = data && data.error === 'This account is switched off'
    ? 'This account is switched off. Please contact the office.'
    : 'Your sign-in has expired. Please sign in again.'
  sendToLogin(msg)
}

async function request(method, path, body, isPublic = false) {
  const headers = { 'Content-Type': 'application/json' }
  if (!isPublic) {
    const token = getToken()
    if (token) headers['Authorization'] = `Bearer ${token}`
  }
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!isPublic && path !== '/api/auth/login') handleUnauthorized(res, data, !!headers['Authorization'])
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed'), { status: res.status, data })
  return data
}

async function upload(path, formData) {
  const token = getToken()
  const headers = {}
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${BASE}${path}`, { method: 'POST', headers, body: formData })
  const data = await res.json().catch(() => ({}))
  handleUnauthorized(res, data, !!token)
  if (!res.ok) throw Object.assign(new Error(data.error || 'Upload failed'), { status: res.status })
  return data
}

const api = {
  get:    (path)         => request('GET',    path),
  post:   (path, body)   => request('POST',   path, body),
  // No sign-in token sent (e.g. Face ID sign-in before anyone is signed in).
  postPublic: (path, body) => request('POST', path, body, true),
  put:    (path, body)   => request('PUT',    path, body),
  delete: (path)         => request('DELETE', path),
  upload: (path, fd)     => upload(path, fd),
  setToken: (token)      => { sendingToLogin = false; localStorage.setItem('crm_token', token) },
  clearToken: ()         => localStorage.removeItem('crm_token'),
  getToken,
  tokenExpired,
  sendToLogin,
}

export default api
