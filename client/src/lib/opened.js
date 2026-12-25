// Remembers when someone opened the app after their working hours without a break yet that
// day, so the reminders can start from that moment. Saved, so a page reload keeps the same
// time and the corner Pip in the desktop app sees it too.
import { atTime } from './time.js'

const OPENED_KEY = 'deskbloom-opened-at'

export function openedAt() {
  const saved = localStorage.getItem(OPENED_KEY)
  return saved ? new Date(saved) : null
}

// Returns true when this opening starts a new evening round of reminders.
export function noteOpened(profile, today, now) {
  if (!today.workday || today.skipped || today.done_count > 0) return false
  if (now < atTime(profile.work_end, now)) return false
  const saved = openedAt()
  // A reload while that reminder is still ahead doesn't push it back.
  if (saved && saved <= now && saved.getTime() + profile.break_wait_minutes * 60_000 > now.getTime()) return false
  localStorage.setItem(OPENED_KEY, now.toISOString())
  return true
}
