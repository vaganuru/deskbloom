// "10:00" + a date -> Date at that local time.
export function atTime(hhmm, base = new Date()) {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(base)
  d.setHours(h, m, 0, 0)
  return d
}

export function tomorrowAt(hhmm, now = new Date()) {
  const d = new Date(now)
  d.setDate(d.getDate() + 1)
  return atTime(hhmm, d)
}

export function isWithinWorkHours(profile, now = new Date()) {
  if (!profile.workdays.includes(now.getDay())) return false
  return now >= atTime(profile.work_start, now) && now < atTime(profile.work_end, now)
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// The next workday after `now` at the given time, e.g. Friday -> Monday 10:00.
export function nextWorkdayAt(hhmm, workdays, now = new Date()) {
  const d = new Date(now)
  for (let i = 1; i <= 7; i++) {
    d.setDate(d.getDate() + 1)
    if (workdays.includes(d.getDay())) return atTime(hhmm, d)
  }
  return tomorrowAt(hhmm, now)
}

// "tomorrow" or a weekday name like "Monday".
export function dayLabel(date, now = new Date()) {
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (date.toDateString() === tomorrow.toDateString()) return 'tomorrow'
  return date.toLocaleDateString('en-GB', { weekday: 'long' })
}

export const reminderInWorkHours = ({ work_start, work_end, reminder_time }) =>
  reminder_time >= work_start && reminder_time < work_end
