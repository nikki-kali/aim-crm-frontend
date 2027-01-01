// Choices remembered on this phone: light or dark, sound, view, tour.
// Storage can be blocked, so every read and write may fail quietly.
const read = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, value) => { try { localStorage.setItem(key, value) } catch { /* not remembered */ } }

export const savedMode = () => (read('aim-mode') === 'light' ? 'light' : 'dark')
export const saveMode = (mode) => write('aim-mode', mode)

export const savedView = () => { const v = read('aim-view'); return ['crm', 'lead', 'rep'].includes(v) ? v : '' }
export const saveView = (view) => write('aim-view', view)

// If storage is blocked the tour would come back on every visit, so treat it as seen.
export const tourSeen = (id) => {
  try { return (localStorage.getItem('aim-toured') || '').split(',').includes(String(id)) } catch { return true }
}
export const markTourSeen = (id) => { if (!tourSeen(id)) write('aim-toured', [read('aim-toured'), id].filter(Boolean).join(',')) }

export const motionOn = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ── Sounds: made in the page, no files ─────────────────────────────────────
let audio = null
let sound = read('aim-sound') !== 'off'
export const soundOn = () => sound
export const setSound = (on) => { sound = on; write('aim-sound', on ? 'on' : 'off') }

// notes: [pitch in Hz, start in s, length in s, loudness]
export function play(notes) {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!sound || !AC) return
  try {
    audio = audio || new AC()
    if (audio.state !== 'running') audio.resume()
    for (const [pitch, start, length, loud] of notes) {
      const o = audio.createOscillator()
      const g = audio.createGain()
      const t = audio.currentTime + 0.01 + start
      o.type = 'sine'
      o.frequency.value = pitch
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(loud, t + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t + length)
      o.connect(g)
      g.connect(audio.destination)
      o.start(t)
      o.stop(t + length + 0.02)
    }
  } catch { /* no sound */ }
}
export const SOUNDS = {
  open: [[659, 0, 0.16, 0.07], [988, 0.06, 0.28, 0.06], [1976, 0.06, 0.2, 0.012]],
  back: [[880, 0, 0.13, 0.055], [587, 0.055, 0.22, 0.055]],
  tick: [[1175, 0, 0.07, 0.05]],
  slide: [[784, 0, 0.09, 0.05], [1047, 0.045, 0.13, 0.05]],
  end: [[262, 0, 0.14, 0.08]],
}
