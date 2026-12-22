// DeskBloom's engine runs inside the app: it answers the same requests the server used
// to, from data kept on this device. It works offline and nothing leaves the device.
import { now as clockNow } from '../lib/clock.js'
import { t } from '../lib/i18n.js'
import { HABITS, catalogHabits, habitDetails } from './catalog.js'
import { addDays, clockTime, isoDate } from './dates.js'
import { growth, growthJson, stagesJson } from './growth.js'
import {
  PROFILE_DEFAULTS,
  activeHabit,
  checkedInOn,
  createdOn,
  currentHabit,
  dailyGoal,
  doneOn,
  habitErrors,
  habitJson,
  isFullDay,
  isWorkday,
  nextBreakAt,
  permittedProfile,
  profileErrors,
  profileJson,
  rotation,
} from './profile.js'
import { habitReport, orchard, weekHistory } from './reports.js'
import { getToken, loadData, newToken, nextId, saveData } from './store.js'
import { testMode } from './testMode.js'

export class ApiError extends Error {
  constructor(status, messages) {
    super(messages.join(', '))
    this.status = status
    this.messages = messages
  }
}

const fail = (status, ...messages) => {
  throw new ApiError(status, messages)
}
const missing = (name) => fail(400, `param is missing or the value is empty: ${name}`)
const present = (v) => v !== null && v !== undefined && String(v).trim() !== ''
const isDone = (c) => c.status === 'done'

// One request against the device's data. Mirrors the old /api/v1 routes.
export function handleRequest(method, fullPath, body = {}) {
  const url = new URL(fullPath, 'http://deskbloom.local')
  const route = `${method.toUpperCase()} ${url.pathname.replace(/\/+$/, '')}`
  const data = loadData()
  const before = JSON.stringify(data)
  const now = clockNow()
  const ctx = { data, now, today: isoDate(now), body: body || {}, query: url.searchParams }

  try {
    return run(route, ctx)
  } finally {
    if (JSON.stringify(data) !== before) saveData(data)
  }
}

function run(route, ctx) {
  if (route === 'GET /catalog') return { habits: catalogHabits(), stages: stagesJson(), test_mode: testMode() }
  if (route === 'POST /profile') return createProfile(ctx)

  authenticate(ctx)
  const noteRoute = route.match(/^PATCH \/check_ins\/(\d+)$/)
  if (noteRoute) return addNote(ctx, Number(noteRoute[1]))

  switch (route) {
    case 'GET /profile':
      return dashboard(ctx)
    case 'PATCH /profile':
      return updateProfile(ctx)
    case 'DELETE /profile':
      ctx.data.profile = null
      ctx.data.habits = []
      ctx.data.checkIns = []
      return null
    case 'PATCH /habit':
      return updateHabit(ctx)
    case 'POST /habit/reminder':
      return remindAt(ctx)
    case 'DELETE /habit/reminder':
      mainHabit(ctx).remind_at = null
      return dashboard(ctx)
    case 'GET /check_ins':
      return { check_ins: [...ctx.data.checkIns].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 50).map(checkInJson) }
    case 'POST /check_ins':
      return checkIn(ctx)
    case 'GET /report':
      return habitReport(ctx.data, ctx.query.get('period') || '', ctx.today)
    case 'POST /test_mode/sample_history':
      return sampleHistory(ctx)
    case 'DELETE /test_mode/today':
      return resetToday(ctx)
    default:
      return fail(404, t('Not found'))
  }
}

// The device must hold the key that onboarding gave it.
function authenticate({ data }) {
  const token = getToken()
  if (!token || !data.profile || data.profile.device_token !== token) fail(401, t('Unknown device. Please set up Pip again.'))
}

function mainHabit({ data }) {
  return activeHabit(data) || fail(404, t('Not found'))
}

function createHabit(ctx, attrs) {
  const habit = {
    id: nextId(ctx.data),
    kind: attrs.kind,
    duration_minutes: attrs.duration_minutes,
    active: attrs.active ?? true,
    minions_grown: attrs.minions_grown ?? 0,
    remind_at: null,
    selected_on: attrs.selected_on ?? null,
    created_at: ctx.now.toISOString(),
  }
  ctx.data.habits.push(habit)
  return habit
}

const makeHabit = (ctx) => (attrs) => createHabit(ctx, attrs)

const checkInJson = (c) => ({ id: c.id, status: c.status, on_date: c.on_date, note: c.note, duration_minutes: c.duration_minutes, created_at: c.created_at })

// The dashboard shows the habit for the next break (the daily mix takes turns),
// while the main habit keeps the count of grown days and the "remind me" time.
function dashboard(ctx) {
  const { data, today, now } = ctx
  const main = activeHabit(data)
  const habit = currentHabit(data, today, makeHabit(ctx))
  const todays = habit ? data.checkIns.filter((c) => c.on_date === today) : []
  const done = todays.filter(isDone).length
  const goal = dailyGoal(data.profile)
  const opens = nextBreakAt(data, today, now)
  return {
    profile: profileJson(data),
    habit: habit && { ...habitJson(habit), ...(main && { minions_grown: main.minions_grown, remind_at: main.remind_at }) },
    main_habit: main && habitJson(main),
    rotation: rotation(data, makeHabit(ctx)).map((h) => {
      const details = habitDetails(h.kind)
      return { kind: h.kind, title: details.title, emoji: details.emoji }
    }),
    minion: habit && growthJson(done, goal),
    today: {
      date: today,
      workday: isWorkday(data.profile, today),
      done_count: done,
      goal,
      complete: done >= goal,
      checked_in: checkedInOn(data, today),
      habit_locked: Boolean(main && main.selected_on === today),
      skipped: todays.some((c) => c.status === 'skipped'),
      next_break_at: opens && opens.toISOString(),
    },
    history: weekHistory(data, main, today),
    orchard: orchard(data),
  }
}

// Onboarding: creates the profile and the first habit in one step.
function createProfile(ctx) {
  const { body, data } = ctx
  if (!body.habit || typeof body.habit !== 'object') missing('habit')
  const profile = { ...PROFILE_DEFAULTS, ...permittedProfile(body.profile || {}) }
  const kind = body.habit.kind ?? null
  const duration = present(body.habit.duration_minutes) ? Number(body.habit.duration_minutes) : HABITS[kind]?.default_duration
  const habitDraft = { kind, duration_minutes: duration ?? null }
  const errors = [...profileErrors(profile), ...habitErrors(habitDraft).map((m) => `Habit ${m.toLowerCase()}`)]
  if (errors.length) fail(422, ...errors)

  Object.assign(data, { profile: { ...profile, device_token: newToken(), created_at: ctx.now.toISOString() }, habits: [], checkIns: [] })
  createHabit(ctx, { ...habitDraft, selected_on: ctx.today })
  return { ...dashboard(ctx), device_token: data.profile.device_token }
}

// New hours or a new interval change the daily goal. Breaks made so far remember the old one.
function keepGoals(data, nextGoal) {
  const goal = dailyGoal(data.profile)
  if (goal === nextGoal) return
  for (const c of data.checkIns) if (isDone(c) && !c.goal) c.goal = goal
}

function updateProfile(ctx) {
  const next = { ...ctx.data.profile, ...permittedProfile(ctx.body.profile || {}) }
  const errors = profileErrors(next)
  if (errors.length) fail(422, ...errors)
  keepGoals(ctx.data, dailyGoal(next))
  ctx.data.profile = next
  return dashboard(ctx)
}

// Change the duration, or switch to another habit. Switching keeps the old habit, its
// check-ins and the count of grown days. A habit stays for the day it was picked.
function updateHabit(ctx) {
  const attrs = ctx.body.habit
  if (!attrs || typeof attrs !== 'object') missing('habit')
  const habit = mainHabit(ctx)
  const switching = present(attrs.kind) && attrs.kind !== habit.kind
  if (switching && habit.selected_on === ctx.today) {
    fail(422, t('You picked {habit} today. You can change your habit tomorrow.', { habit: habitDetails(habit.kind).title }))
  }

  if (switching) {
    const duration = present(attrs.duration_minutes) ? Number(attrs.duration_minutes) : HABITS[attrs.kind]?.default_duration
    const draft = { kind: attrs.kind, duration_minutes: duration ?? null }
    const errors = habitErrors(draft)
    if (errors.length) fail(422, ...errors)
    habit.active = false
    createHabit(ctx, { ...draft, minions_grown: habit.minions_grown, selected_on: ctx.today })
    return dashboard(ctx)
  }

  if (Object.hasOwn(attrs, 'duration_minutes')) {
    const duration = attrs.duration_minutes === null || attrs.duration_minutes === '' ? null : Number(attrs.duration_minutes)
    const errors = habitErrors({ ...habit, duration_minutes: duration })
    if (errors.length) fail(422, ...errors)
    habit.duration_minutes = duration
  }
  return dashboard(ctx)
}

// "Remind me tomorrow" after skipping a day. The app shows the notification.
function remindAt(ctx) {
  const raw = ctx.body.remind_at
  if (!present(raw)) missing('remind_at')
  const at = new Date(raw)
  if (Number.isNaN(at.getTime())) fail(422, t('Reminder time is not a valid date'))
  if (at <= ctx.now || at > new Date(ctx.now.getTime() + 8 * 24 * 3600_000)) fail(422, t('Reminder time must be within the next 7 days'))
  if (!isWorkday(ctx.data.profile, isoDate(at))) fail(422, t('Reminders are only for your workdays'))
  mainHabit(ctx).remind_at = at.toISOString()
  return dashboard(ctx)
}

// Why "I did it" or "Not today" can't be answered right now, if there's a reason.
function checkInBlocker(ctx, status) {
  const { data, today, now } = ctx
  if (!isWorkday(data.profile, today)) return t('Today is your day off. Pip is resting too.')
  const todays = data.checkIns.filter((c) => c.on_date === today)
  if (todays.some((c) => c.status === 'skipped')) return t("You're resting today. See you on your next workday!")
  if (status !== 'done') return null
  if (todays.filter(isDone).length >= dailyGoal(data.profile)) return t('Pip is fully grown for today. See you on your next workday!')
  const opens = nextBreakAt(data, today, now)
  return opens ? t('Pip is still growing from your last break. Your next break opens at {time}.', { time: clockTime(opens) }) : null
}

// "I did it" (done) or "Not today" (skipped). Each "I did it" grows today's Pip;
// reaching the daily goal counts one more fully grown day.
function checkIn(ctx) {
  const { data, today, now, body } = ctx
  const status = body.status
  if (!present(status)) missing('status')
  const blocker = checkInBlocker(ctx, status)
  if (blocker) fail(422, blocker)

  const habit = currentHabit(data, today, makeHabit(ctx)) || mainHabit(ctx)
  const note = body.note ?? null
  const errors = []
  if (!['done', 'skipped'].includes(status)) errors.push('Status is not included in the list')
  if (note && String(note).length > 500) errors.push('Note is too long (maximum is 500 characters)')
  if (errors.length) fail(422, ...errors)

  const goal = dailyGoal(data.profile)
  const grown = () => growth(doneOn(data, today).length, goal)
  const before = grown()
  const alreadyFull = isFullDay(doneOn(data, today), goal)
  const record = {
    id: nextId(data),
    habit_id: habit.id,
    on_date: today,
    status,
    note,
    duration_minutes: status === 'done' ? habit.duration_minutes : 0,
    created_at: now.toISOString(),
  }
  data.checkIns.push(record)
  if (status === 'done') {
    habit.remind_at = null
    // The main habit keeps the count, whichever habit of the mix finished the day.
    if (grown().max && !alreadyFull) (activeHabit(data) || habit).minions_grown += 1
  }
  const after = grown()
  return {
    ...dashboard(ctx),
    check_in: checkInJson(record),
    leveled_up: after.stage.level > before.stage.level,
    reached_max: after.max && !before.max,
  }
}

// A reflection note: "Want to write down why?"
function addNote(ctx, id) {
  const record = ctx.data.checkIns.find((c) => c.id === id) || fail(404, t('Not found'))
  const note = ctx.body.note
  if (!present(note)) missing('note')
  if (String(note).length > 500) fail(422, 'Note is too long (maximum is 500 characters)')
  record.note = String(note)
  return { check_in: checkInJson(record) }
}

// ── Test mode ──────────────────────────────────────────────────────
const NOTES = ['Back-to-back meetings', 'Deadline day', 'Felt tired', 'Forgot, sorry Pip']

// A small repeatable random number generator, so sample history is the same every time.
function seededRandom(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let x = Math.imul(a ^ (a >>> 15), 1 | a)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

function requireTestMode() {
  if (!testMode()) fail(404, t('Not found'))
}

// Fills past workdays (that have no answers yet) with a realistic mix of full days,
// partial days and rest days, so reports have something to show.
function sampleHistory(ctx) {
  requireTestMode()
  const { data, today } = ctx
  const days = Math.min(90, Math.max(1, parseInt(ctx.body.days ?? 30, 10) || 0))
  const habit = mainHabit(ctx)
  const goal = dailyGoal(data.profile)
  const random = seededRandom(days * 7919 + goal)
  const add = (date, status, extra = {}) =>
    data.checkIns.push({
      id: nextId(data),
      habit_id: habit.id,
      on_date: date,
      status,
      note: null,
      duration_minutes: 0,
      created_at: new Date(`${date}T12:00:00`).toISOString(),
      ...extra,
    })

  const first = addDays(today, -days)
  let created = 0
  for (let date = first; date < today; date = addDays(date, 1)) {
    if (!isWorkday(data.profile, date) || checkedInOn(data, date)) continue
    const roll = random()
    if (roll < 0.15) {
      add(date, 'skipped', { note: NOTES[Math.floor(random() * NOTES.length)] })
    } else {
      const count = roll < 0.55 ? goal : 1 + Math.floor(random() * (Math.max(goal, 2) - 1))
      for (let i = 0; i < count; i++) add(date, 'done', { duration_minutes: habit.duration_minutes })
      if (count >= goal) habit.minions_grown += 1
    }
    created += 1
  }
  if (createdOn(data.profile) > first) data.profile.created_at = new Date(`${first}T00:00:00`).toISOString()
  return { ...dashboard(ctx), sample_days: created }
}

// Clears today's answers so the same day can be tested again.
function resetToday(ctx) {
  requireTestMode()
  ctx.data.checkIns = ctx.data.checkIns.filter((c) => c.on_date !== ctx.today)
  mainHabit(ctx).remind_at = null
  return dashboard(ctx)
}
