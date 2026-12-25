import { desktop } from './desktop.js'

// Browser-level notifications (the app is browser only).
export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window

export const notificationPermission = () => (notificationsSupported() ? Notification.permission : 'unsupported')

export async function askNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported'
  if (Notification.permission !== 'default') return Notification.permission
  return Notification.requestPermission()
}

export function showNotification(title, body, { silent = false } = {}) {
  if (notificationPermission() !== 'granted') return null
  const n = new Notification(title, { body, silent, tag: 'mindful-minion', icon: `${import.meta.env.BASE_URL}icons/icon-192.png` })
  n.onclick = () => {
    // In the desktop app the corner Pip sends the reminder; a click should open the full app.
    if (desktop()) desktop().openMain()
    else window.focus()
    n.close()
  }
  return n
}

// Calls `fn` at `when` (a Date). It looks at the clock at least every 30 seconds, because
// on some computers a timer stands still while the computer sleeps and would come late.
const LOOK_MS = 30_000
export function scheduleAt(when, fn, now = Date.now()) {
  const due = Date.now() + (when.getTime() - now)
  let id
  const wait = () => {
    const left = Math.max(0, due - Date.now())
    id = setTimeout(() => (Date.now() >= due ? fn() : wait()), Math.min(left, LOOK_MS))
  }
  wait()
  return () => clearTimeout(id)
}
