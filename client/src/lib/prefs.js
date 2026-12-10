// Comfort settings for this device: larger text and calmer motion.
// They live in the browser, are applied as classes on <html>, and work before sign-up too.
const KEY = 'deskbloom-prefs'
const DEFAULTS = { largeText: false, calmMotion: false }

export function loadPrefs() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}

export function applyPrefs(prefs = loadPrefs(), root = document.documentElement) {
  root.classList.toggle('large-text', Boolean(prefs.largeText))
  root.classList.toggle('calm-motion', Boolean(prefs.calmMotion))
}

export function savePrefs(prefs) {
  const next = { ...loadPrefs(), ...prefs }
  localStorage.setItem(KEY, JSON.stringify(next))
  applyPrefs(next)
  return next
}
