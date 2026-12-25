// Snooze and focus mode: until when the reminders wait. Saved, so a page reload and the
// corner Pip in the desktop app know them too.
export const SNOOZE_KEY = 'mindful-minion-snooze-until'
export const FOCUS_KEY = 'deskbloom-focus-until'

export function savedUntil(key) {
  const saved = localStorage.getItem(key)
  return saved ? new Date(saved) : null
}

export function forgetPauses() {
  localStorage.removeItem(SNOOZE_KEY)
  localStorage.removeItem(FOCUS_KEY)
}

// When a snoozed reminder really comes: never in the middle of focus mode.
export const snoozeDue = (snooze, focus) => (snooze && focus && focus > snooze ? focus : snooze)
