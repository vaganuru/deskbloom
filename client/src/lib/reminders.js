import { t } from './i18n.js'
import { atTime } from './time.js'

export const REMINDER_INTERVALS = [45, 60, 90]

// Reminder times in a working day: every `interval` minutes after the start, before the end,
// leaving out quiet hours (for example lunch).
export function reminderSlots(workStart, workEnd, interval, quietStart = null, quietEnd = null) {
  const [sh, sm] = workStart.split(':').map(Number)
  const [eh, em] = workEnd.split(':').map(Number)
  const slots = []
  for (let m = sh * 60 + sm + interval; m < eh * 60 + em; m += interval) {
    slots.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
  }
  if (!quietStart || !quietEnd) return slots
  return slots.filter((slot) => slot < quietStart || slot >= quietEnd)
}

// Today's reminder times (Dates) still ahead of `now`: the regular slots, plus a nudge
// after each meeting when that's switched on. Workdays and working hours only.
// `nextBreakAt`: after an "I did it", nothing before the next break opens, and a reminder right then.
export function reminderSchedule(profile, now = new Date(), meetings = [], nextBreakAt = null) {
  if (!profile.workdays.includes(now.getDay())) return []
  const start = atTime(profile.work_start, now)
  const end = atTime(profile.work_end, now)
  const times = profile.reminder_slots.map((t) => atTime(t, now))
  if (profile.remind_after_meetings) {
    meetings.forEach((m) => times.push(new Date(m.end.getTime() + profile.meeting_buffer_minutes * 60_000)))
  }

  if (nextBreakAt) times.push(new Date(nextBreakAt))

  const seen = new Set()
  return times
    .filter((t) => t > now && t >= start && t < end && (!nextBreakAt || t >= nextBreakAt))
    .sort((a, b) => a - b)
    .filter((t) => !seen.has(t.getTime()) && seen.add(t.getTime()))
}

export function describeReminders(profile) {
  const n = profile.reminder_interval_minutes
  return profile.remind_after_meetings ? t('every {n} minutes and after meetings', { n }) : t('every {n} minutes', { n })
}
