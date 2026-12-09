import { atTime } from './time.js'

export const REMINDER_MODES = [
  { value: 'daily', label: 'Once a day' },
  { value: 'times', label: '3 times a day' },
  { value: 'interval', label: 'Every 90 minutes' },
  { value: 'after_meetings', label: 'After my meetings (Google Calendar)' },
]

// Today's reminder times (Dates) still ahead of `now`, only on workdays and inside working hours.
// `meetings` is a list of { end: Date } from Google Calendar (after_meetings mode).
export function reminderSchedule(profile, now = new Date(), meetings = []) {
  if (!profile.workdays.includes(now.getDay())) return []
  const start = atTime(profile.work_start, now)
  const end = atTime(profile.work_end, now)
  let times = []

  switch (profile.reminder_mode) {
    case 'times':
      times = profile.reminder_times.map((t) => atTime(t, now))
      break
    case 'interval': {
      const step = profile.reminder_interval_minutes * 60_000
      for (let t = start.getTime() + step; t < end.getTime(); t += step) times.push(new Date(t))
      break
    }
    case 'after_meetings':
      times = meetings.map((m) => new Date(m.end.getTime() + profile.meeting_buffer_minutes * 60_000))
      // No meetings (or calendar not connected): fall back to the daily reminder.
      if (times.length === 0) times = [atTime(profile.reminder_time, now)]
      break
    default:
      times = [atTime(profile.reminder_time, now)]
  }

  const seen = new Set()
  return times
    .filter((t) => t > now && t >= start && t < end)
    .sort((a, b) => a - b)
    .filter((t) => !seen.has(t.getTime()) && seen.add(t.getTime()))
}

export function describeReminders(profile) {
  switch (profile.reminder_mode) {
    case 'times':
      return `at ${profile.reminder_times.join(', ')}`
    case 'interval':
      return `every ${profile.reminder_interval_minutes} minutes`
    case 'after_meetings':
      return `${profile.meeting_buffer_minutes} min after each meeting`
    default:
      return `once a day at ${profile.reminder_time}`
  }
}
