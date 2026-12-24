// Face ID / fingerprint sign-in (passkeys). The phone keeps the key behind its
// own Face ID / fingerprint; the backend (/api/auth/passkey/*) keeps only the
// public half. Works in the installed app on iPhone (iOS 16+) and Android.
import { startRegistration, startAuthentication } from '@simplewebauthn/browser'
import api from './api'

// Set on this device once quick sign-in is turned on here, so the sign-in
// page knows to show the Face ID / fingerprint button. Kept on sign-out: the
// button still needs the phone owner's face or finger to work.
const READY_KEY = 'crm_passkey_ready'
const SKIP_PREFIX = 'crm_passkey_skip:'
const ASK_AGAIN_MS = 30 * 24 * 60 * 60 * 1000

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
function setReady(on) {
  try { on ? localStorage.setItem(READY_KEY, '1') : localStorage.removeItem(READY_KEY) } catch {}
}

// "Not now" on the offer: don't ask this user again on this device for 30 days.
export function offerSkipped(userId) {
  try {
    const at = Number(localStorage.getItem(SKIP_PREFIX + userId))
    return !!at && Date.now() - at < ASK_AGAIN_MS
  } catch { return false }
}
export function skipOffer(userId) {
  try { localStorage.setItem(SKIP_PREFIX + userId, String(Date.now())) } catch {}
}

// Needs a signed-in user (right after the password sign-in).
export async function turnOnPasskey() {
  const options = await api.post('/api/auth/passkey/register-options')
  let attestation
  try {
    attestation = await startRegistration({ optionsJSON: options })
  } catch (err) {
    // This phone already has quick sign-in for this user.
    if (err?.name === 'InvalidStateError' || err?.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED') {
      setReady(true)
      return
    }
    throw err
  }
  await api.post('/api/auth/passkey/register', attestation)
  setReady(true)
}

// Returns { token, user } from the backend.
export async function passkeySignIn() {
  const { flowId, options } = await api.postPublic('/api/auth/passkey/login-options')
  const response = await startAuthentication({ optionsJSON: options })
  try {
    return await api.postPublic('/api/auth/passkey/login', { flowId, response })
  } catch (err) {
    if (err?.data?.code === 'passkey_unknown') setReady(false)
    throw err
  }
}

// True when the person closed the Face ID / fingerprint prompt themselves.
export function cancelledByUser(err) {
  return err?.name === 'NotAllowedError' || err?.name === 'AbortError'
}
