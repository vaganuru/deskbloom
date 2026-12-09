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
