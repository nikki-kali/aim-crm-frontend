// Face ID / fingerprint sign-in (passkeys). The phone keeps the key behind its
// own Face ID / fingerprint; the backend (/api/auth/passkey/*) keeps only the
// public half. Works in the installed app on iPhone (iOS 16+) and Android.
import { startRegistration, startAuthentication } from '@simplewebauthn/browser'
import api from './api'

// Set on this device once quick sign-in is turned on here, so the sign-in
// page knows to show the Face ID / fingerprint button. Kept on sign-out: the
// button still needs the phone owner's face or finger to work.
const READY_KEY = 'crm_passkey_ready'
// Which users turned it on here (a shared device can have more than one).
const USER_PREFIX = 'crm_passkey_ready:'
// "Not now" lasts until the app is opened again, so we keep offering it.
const ASKED_KEY = 'crm_passkey_asked'
const SIGNED_OUT_KEY = 'crm_signed_out'

export async function passkeySupported() {
  try {
    if (!window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) return false
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  } catch {
    return false
  }
}

export function passkeyReadyHere() {
  try { return localStorage.getItem(READY_KEY) === '1' } catch { return false }
}
function setReady(userId, keyId) {
  try {
    localStorage.setItem(READY_KEY, '1')
    if (userId) localStorage.setItem(USER_PREFIX + userId, keyId || '1')
  } catch {}
}
// The backend no longer knows this device's key (for example after an admin
// set a new password): forget it here, so it's offered again.
function clearReady() {
  try {
    Object.keys(localStorage)
      .filter((k) => k === READY_KEY || k.startsWith(USER_PREFIX))
      .forEach((k) => localStorage.removeItem(k))
  } catch {}
}
export function passkeyReadyFor(userId) {
  try { return !!localStorage.getItem(USER_PREFIX + userId) } catch { return false }
}
// The backend says which keys the user still has. If this device's key is gone
// (an admin set a new password), forget it, so quick sign-in is offered again.
export function syncPasskeys(userId, ids) {
  if (!userId || !Array.isArray(ids)) return
  try {
    const mine = localStorage.getItem(USER_PREFIX + userId)
    if (!mine || (mine === '1' ? ids.length > 0 : ids.includes(mine))) return
    localStorage.removeItem(USER_PREFIX + userId)
    if (!Object.keys(localStorage).some((k) => k.startsWith(USER_PREFIX))) localStorage.removeItem(READY_KEY)
  } catch {}
}

export function askedThisSession() {
  try { return sessionStorage.getItem(ASKED_KEY) === '1' } catch { return false }
}
export function markAsked() {
  try { sessionStorage.setItem(ASKED_KEY, '1') } catch {}
}

// Someone who just signed out shouldn't get a Face ID prompt straight away.
export function noteSignedOut() {
  try { sessionStorage.setItem(SIGNED_OUT_KEY, '1') } catch {}
}
export function justSignedOut() {
  try { return sessionStorage.getItem(SIGNED_OUT_KEY) === '1' } catch { return false }
}
function clearSignedOut() {
  try { sessionStorage.removeItem(SIGNED_OUT_KEY) } catch {}
}

// Needs a signed-in user and their password: the backend checks it again, so
// someone holding an unlocked phone can't add their own face or finger.
export async function turnOnPasskey(userId, password) {
  const options = await api.post('/api/auth/passkey/register-options', { password })
  let attestation
  try {
    attestation = await startRegistration({ optionsJSON: options })
  } catch (err) {
    // This phone already has quick sign-in for this user.
    if (err?.name === 'InvalidStateError' || err?.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED') {
      setReady(userId)
      return
    }
    throw err
  }
  await api.post('/api/auth/passkey/register', attestation)
  setReady(userId, attestation.id)
}

// Returns { token, user } from the backend.
export async function passkeySignIn() {
  const { flowId, options } = await api.postPublic('/api/auth/passkey/login-options')
  const response = await startAuthentication({ optionsJSON: options })
  try {
    const result = await api.postPublic('/api/auth/passkey/login', { flowId, response })
    setReady(result.user?.id, response.id)
    clearSignedOut()
    return result
  } catch (err) {
    if (err?.data?.code === 'passkey_unknown') clearReady()
    throw err
  }
}

// True when the person closed the Face ID / fingerprint prompt themselves.
export function cancelledByUser(err) {
  return err?.name === 'NotAllowedError' || err?.name === 'AbortError'
}
