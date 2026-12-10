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
  const n = new Notification(title, { body, silent, tag: 'mindful-minion', icon: '/icons/icon-192.png' })
  n.onclick = () => {
    window.focus()
    n.close()
  }
  return n
}

// Calls `fn` at `when` (a Date). setTimeout can't wait more than ~24.8 days.
export function scheduleAt(when, fn, now = Date.now()) {
  const delay = Math.min(Math.max(0, when.getTime() - now), 2 ** 31 - 1)
  const id = setTimeout(fn, delay)
  return () => clearTimeout(id)
}
