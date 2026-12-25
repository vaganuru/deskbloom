// Someone who used a tester build may still have a pretend clock, and breaks dated in the
// future. The app for everyone has no test mode to undo that, so it tidies up by itself.
import { OFFSET_KEY, now as clockNow } from '../lib/clock.js'
import { isoDate } from './dates.js'
import { orchard } from './reports.js'
import { loadData, saveData } from './store.js'
import { testMode } from './testMode.js'

// Set once a device is tidy. Only then can future dates mean that the computer's clock
// was wrong for a while, and those breaks are real, so they are left alone.
const TIDY_KEY = 'deskbloom-real-time'
// Moments saved on the pretend clock.
const MOMENTS = ['mindful-minion-snooze-until', 'deskbloom-focus-until', 'deskbloom-opened-at']

// `restored`: the data just came from a backup file, which may be from a tester build.
export function leaveTestMode({ restored = false } = {}) {
  if (testMode()) {
    localStorage.removeItem(TIDY_KEY)
    return
  }
  const pretending = localStorage.getItem(OFFSET_KEY) !== null
  if (localStorage.getItem(TIDY_KEY) && !pretending && !restored) return

  const data = loadData()
  if (data.profile) {
    dropFuture(data)
    saveData(data)
  }
  if (pretending) MOMENTS.forEach((key) => localStorage.removeItem(key))
  localStorage.removeItem(OFFSET_KEY)
  localStorage.setItem(TIDY_KEY, '1')
}

function dropFuture(data) {
  const now = clockNow()
  const today = isoDate(now)
  const isFuture = (moment) => Boolean(moment) && new Date(moment) > now
  const grownBefore = orchard(data).total
  data.checkIns = data.checkIns.filter((c) => c.on_date <= today && !isFuture(c.created_at))
  const grownLess = grownBefore - orchard(data).total

  if (isFuture(data.profile.created_at)) data.profile.created_at = now.toISOString()
  for (const habit of data.habits) {
    if (habit.selected_on > today) habit.selected_on = null
    // A real "remind me" is at most a week ahead.
    if (isFuture(habit.remind_at) && new Date(habit.remind_at) - now > 8 * 24 * 3600_000) habit.remind_at = null
    if (habit.active) habit.minions_grown = Math.max(0, habit.minions_grown - grownLess)
  }
}
