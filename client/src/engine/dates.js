// Calendar dates as "YYYY-MM-DD" strings in the device's own time zone. Strings in
// this form sort and compare in date order.
const pad = (n) => String(n).padStart(2, '0')

export const isoDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export function parseDate(text) {
  const [y, m, d] = text.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(text, days) {
  const date = parseDate(text)
  date.setDate(date.getDate() + days)
  return isoDate(date)
}

export const weekdayOf = (text) => parseDate(text).getDay()

const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const shortWeekday = (text) => SHORT[weekdayOf(text)]

// Every date from `from` to `to`, both included.
export function datesBetween(from, to) {
  const list = []
  for (let d = from; d <= to; d = addDays(d, 1)) list.push(d)
  return list
}

// "14:05" for a moment, in local time.
export const clockTime = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`

// The local calendar date of a stored moment (an ISO time).
export const dateOfMoment = (iso) => isoDate(new Date(iso))

// Rounds halves away from zero, so -2.5 -> -3 like 2.5 -> 3.
export const roundHalfAway = (x) => Math.sign(x) * Math.round(Math.abs(x))
