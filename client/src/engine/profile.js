// The profile's rules: working hours, reminder times, the daily mix and quiet hours.
import { HABITS, KINDS, habitDetails, isKind } from './catalog.js'
import { dateOfMoment, weekdayOf } from './dates.js'
import { testMode } from './testMode.js'

export const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/
// Remote workers get a nudge every 45, 60 or 90 minutes during working hours.
export const REMINDER_INTERVALS = [45, 60, 90]
// Test mode only: shorter waits between breaks for quick testing.
export const TEST_WAITS = [1, 2, 5]
// Up to this many extra habits can take turns with the main habit.
export const MAX_MIX = 4

export const PROFILE_DEFAULTS = {
  name: null,
  companion_name: 'Pip',
  work_start: '09:00',
  work_end: '17:00',
  workdays: [1, 2, 3, 4, 5],
  snooze_minutes: 15,
  music_enabled: true,
  sounds_enabled: true,
  reminder_interval_minutes: 60,
  meeting_buffer_minutes: 5,
  remind_after_meetings: false,
  test_wait_minutes: null,
  mix_kinds: [],
  quiet_start: null,
  quiet_end: null,
}

const isDone = (c) => c.status === 'done'
const minutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const present = (v) => v !== null && v !== undefined && String(v).trim() !== ''

// The main habit, picked in onboarding or settings.
export const activeHabit = (data) => data.habits.find((h) => h.active) || null

export const doneOn = (data, date) => data.checkIns.filter((c) => c.on_date === date && isDone(c))

// The extra habits in the daily mix, without the main one.
export function mixList(data) {
  const main = activeHabit(data)?.kind
  const kinds = data.profile.mix_kinds.map((k) => String(k).trim()).filter((k) => k && k !== main)
  return [...new Set(kinds)]
}

// A habit of the mix keeps its own record for its check-ins; an old one is reused.
function mixHabit(data, kind, createHabit) {
  const old = data.habits.filter((h) => h.kind === kind && !h.active).sort((a, b) => a.id - b.id).pop()
  return old || createHabit({ kind, active: false, duration_minutes: HABITS[kind].default_duration })
}

// The habits of the day, in the order they take turns: main first, then the mix.
export function rotation(data, createHabit) {
  const main = activeHabit(data)
  if (!main) return []
  return [main, ...mixList(data).map((kind) => mixHabit(data, kind, createHabit))]
}

// The habit for the next break today: each "I did it" moves on to the next one in the mix.
export function currentHabit(data, date, createHabit) {
  const list = rotation(data, createHabit)
  if (list.length === 0) return null
  return list[doneOn(data, date).length % list.length]
}

// Quiet hours: no reminders between quiet_start and quiet_end.
export const isQuiet = (p, time) => present(p.quiet_start) && present(p.quiet_end) && time >= p.quiet_start && time < p.quiet_end

export const isWorkday = (p, date) => p.workdays.map(Number).includes(weekdayOf(date))

// Reminder times in one working day, e.g. 09:00-17:00 every 60 min -> 10:00, 11:00 ... 16:00.
export function reminderSlots(p) {
  const every = Number(p.reminder_interval_minutes)
  if (!TIME_FORMAT.test(p.work_start || '') || !TIME_FORMAT.test(p.work_end || '') || !(every > 0)) return []
  const slots = []
  for (let m = minutes(p.work_start) + every; m < minutes(p.work_end); m += every) slots.push(hhmm(m))
  return slots.filter((slot) => !isQuiet(p, slot))
}

// How many "I did it" make a full day: one per reminder.
export const dailyGoal = (p) => reminderSlots(p).length

// Was the day fully grown? A break keeps the goal it was made under (see keepGoals), so a
// later change of hours or interval never takes a fully grown day away.
export const isFullDay = (doneList, goal) => doneList.length >= goal || doneList.some((c, i) => c.goal && i + 1 >= c.goal)

// Minutes between two breaks: the reminder interval, or the tester's short wait in test mode.
export const breakWaitMinutes = (p) => (testMode() && p.test_wait_minutes ? p.test_wait_minutes : p.reminder_interval_minutes)

// One break per reminder interval: after an "I did it", the next one opens
// breakWaitMinutes later. Null when a break is open now.
export function nextBreakAt(data, date, now) {
  // A break from well "later" (the computer's clock was set back) must not lock the button.
  const times = doneOn(data, date).map((c) => new Date(c.created_at).getTime()).filter((time) => time <= now.getTime() + 60_000)
  if (times.length === 0) return null
  const opens = new Date(Math.max(...times) + breakWaitMinutes(data.profile) * 60_000)
  return opens > now ? opens : null
}

export const checkedInOn = (data, date) => data.checkIns.some((c) => c.on_date === date)

export const createdOn = (p) => dateOfMoment(p.created_at)

export function profileJson(data) {
  const p = data.profile
  return {
    name: p.name,
    companion_name: p.companion_name,
    work_start: p.work_start,
    work_end: p.work_end,
    workdays: p.workdays.map(Number),
    reminder_interval_minutes: p.reminder_interval_minutes,
    break_wait_minutes: breakWaitMinutes(p),
    test_wait_minutes: testMode() ? p.test_wait_minutes : null,
    reminder_slots: reminderSlots(p),
    daily_goal: dailyGoal(p),
    remind_after_meetings: p.remind_after_meetings,
    meeting_buffer_minutes: p.meeting_buffer_minutes,
    snooze_minutes: p.snooze_minutes,
    music_enabled: p.music_enabled,
    sounds_enabled: p.sounds_enabled,
    mix_kinds: mixList(data),
    quiet_start: p.quiet_start,
    quiet_end: p.quiet_end,
  }
}

export function habitJson(habit) {
  const details = habitDetails(habit.kind)
  return {
    id: habit.id,
    kind: habit.kind,
    title: details.title,
    emoji: details.emoji,
    instruction: details.instruction,
    steps: details.steps,
    tip: details.tip,
    duration_minutes: habit.duration_minutes,
    minions_grown: habit.minions_grown,
    remind_at: habit.remind_at,
  }
}

// ── Changes from the app, checked like a form ──────────────────────

const PROFILE_FIELDS = {
  name: 'text',
  companion_name: 'text',
  work_start: 'text',
  work_end: 'text',
  snooze_minutes: 'number',
  music_enabled: 'boolean',
  sounds_enabled: 'boolean',
  reminder_interval_minutes: 'number',
  remind_after_meetings: 'boolean',
  meeting_buffer_minutes: 'number',
  test_wait_minutes: 'number',
  quiet_start: 'blankable',
  quiet_end: 'blankable',
  workdays: 'list',
  mix_kinds: 'list',
}

const FALSE_WORDS = ['false', '0', 'f', 'off', 'no']

function cast(type, value) {
  if (value === null || value === undefined) return null
  if (type === 'text') return String(value)
  if (type === 'number') return value === '' ? null : Number(value)
  if (type === 'boolean') return value === '' ? null : !FALSE_WORDS.includes(String(value).toLowerCase())
  if (type === 'blankable') return present(value) ? String(value) : null
  return Array.isArray(value) ? value : String(value).split(',')
}

// Only the fields the app may change, in their stored form.
export function permittedProfile(input = {}) {
  const out = {}
  for (const [key, type] of Object.entries(PROFILE_FIELDS)) {
    if (Object.hasOwn(input, key) && !(type === 'list' && !Array.isArray(input[key]))) out[key] = cast(type, input[key])
  }
  if (!testMode()) delete out.test_wait_minutes
  if (out.workdays) out.workdays = out.workdays.map((d) => (/^\d+$/.test(String(d)) ? Number(d) : d))
  if (out.mix_kinds) out.mix_kinds = out.mix_kinds.map(String)
  return out
}

function checkNumber(errors, label, value, from, to) {
  if (typeof value !== 'number' || Number.isNaN(value)) errors.push(`${label} is not a number`)
  else if (!Number.isInteger(value)) errors.push(`${label} must be an integer`)
  else if (value < from || value > to) errors.push(`${label} must be in ${from}..${to}`)
}

// The same checks as a form: every problem, in plain words.
export function profileErrors(p) {
  const errors = []
  if (!present(p.companion_name)) errors.push("Companion name can't be blank")
  else if (p.companion_name.length > 30) errors.push('Companion name is too long (maximum is 30 characters)')
  if (p.name && p.name.length > 50) errors.push('Name is too long (maximum is 50 characters)')
  if (!TIME_FORMAT.test(p.work_start || '')) errors.push('Work start must look like 09:00')
  if (!TIME_FORMAT.test(p.work_end || '')) errors.push('Work end must look like 09:00')
  checkNumber(errors, 'Snooze minutes', p.snooze_minutes, 1, 240)
  if (!REMINDER_INTERVALS.includes(p.reminder_interval_minutes)) errors.push('Reminder interval minutes must be 45, 60 or 90 minutes')
  if (p.test_wait_minutes !== null && !TEST_WAITS.includes(p.test_wait_minutes)) errors.push('Test wait minutes must be 1, 2 or 5 minutes')
  checkNumber(errors, 'Meeting buffer minutes', p.meeting_buffer_minutes, 0, 60)
  if (TIME_FORMAT.test(p.work_start || '') && TIME_FORMAT.test(p.work_end || '') && p.work_end <= p.work_start) {
    errors.push('Work end should be after your start time')
  }
  if (p.workdays.length === 0) errors.push('Workdays pick at least one day')
  else if (p.workdays.some((d) => !/^[0-6]$/.test(String(d)))) errors.push('Workdays must be day numbers from 0 (Sunday) to 6 (Saturday)')
  if (errors.length === 0 && reminderSlots(p).length === 0) errors.push('Your working hours need to be longer than the reminder interval')
  const mix = p.mix_kinds.map((k) => String(k).trim()).filter(Boolean)
  if (mix.some((k) => !KINDS.includes(k))) errors.push('Mix kinds can only use the habits on the list')
  if (new Set(mix).size > MAX_MIX) errors.push(`Mix kinds can have at most ${MAX_MIX} extra habits`)
  if (present(p.quiet_start) || present(p.quiet_end)) {
    if (!present(p.quiet_start) || !present(p.quiet_end)) errors.push('Quiet hours need a start and an end')
    else if (!TIME_FORMAT.test(p.quiet_start) || !TIME_FORMAT.test(p.quiet_end)) errors.push('Quiet hours must look like 12:30')
    else if (p.quiet_end <= p.quiet_start) errors.push('Quiet end should be after the quiet start')
  }
  return errors
}

export function habitErrors(habit) {
  const errors = []
  if (!isKind(habit.kind)) errors.push('Kind is not included in the list')
  checkNumber(errors, 'Duration minutes', habit.duration_minutes, 1, 60)
  return errors
}
