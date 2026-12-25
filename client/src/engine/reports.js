// The week strip, Pip's orchard and the day / week / month reports. They only ever
// celebrate what happened; missed days are never called failures.
import { mark, plural, t } from '../lib/i18n.js'
import { habitDetails } from './catalog.js'
import { addDays, datesBetween, roundHalfAway, shortWeekday } from './dates.js'
import { createdOn, dailyGoal, isFullDay, isWorkday } from './profile.js'

const isDone = (c) => c.status === 'done'
const habitOf = (data, checkIn) => data.habits.find((h) => h.id === checkIn.habit_id)
const byCreated = (a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id - b.id)

function groupByDate(list) {
  const groups = {}
  for (const item of list) (groups[item.on_date] ||= []).push(item)
  return groups
}

const inRange = (data, from, to) => data.checkIns.filter((c) => c.on_date >= from && c.on_date <= to)

// ── The last 7 days ────────────────────────────────────────────────
// A past workday with no answer counts as "not_today", quietly.
export function weekHistory(data, main, today) {
  const p = data.profile
  const goal = dailyGoal(p)
  const from = addDays(today, -6)
  const byDate = main ? groupByDate(inRange(data, from, today)) : {}

  const statusFor = (date, entries, done) => {
    if (isFullDay(entries.filter(isDone), goal)) return 'done'
    if (entries.some((c) => c.status === 'skipped')) return 'skipped'
    if (done > 0) return 'partial'
    if (date === today) return 'today'
    if (!isWorkday(p, date)) return 'rest'
    if (!main || date < createdOn(p)) return 'rest'
    return 'not_today'
  }

  const days = datesBetween(from, today).map((date) => {
    const entries = byDate[date] || []
    const done = entries.filter(isDone).length
    return { date, weekday: shortWeekday(date), status: statusFor(date, entries, done), done_count: done, goal }
  })
  return {
    days_done: days.filter((d) => d.status === 'done').length,
    total_done: data.checkIns.filter(isDone).length,
    days,
  }
}

// ── The orchard ────────────────────────────────────────────────────
// One tree for every day Pip grew fully (all of that day's breaks done).
const ORCHARD_LIMIT = 60

export function orchard(data) {
  const goal = dailyGoal(data.profile)
  const byDate = groupByDate(data.checkIns.filter(isDone).sort(byCreated))
  const trees = Object.entries(byDate)
    .filter(([, list]) => isFullDay(list, goal))
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, list]) => {
      const habit = habitOf(data, list[list.length - 1])
      return { date, kind: habit.kind, emoji: habitDetails(habit.kind).emoji, breaks: list.length }
    })
  return { total: trees.length, trees: trees.slice(0, ORCHARD_LIMIT) }
}

// ── Reports ────────────────────────────────────────────────────────
const PERIODS = { day: 1, week: 7, month: 30 }
const STEPS_PER_WALK_MINUTE = 100 // a gentle walking pace, used for an estimate only
const TREND = {
  day: mark("That's {n}% more breaks than the day before. Great momentum!"),
  week: mark("That's {n}% more breaks than the week before. Great momentum!"),
  month: mark("That's {n}% more breaks than the month before. Great momentum!"),
}

export function habitReport(data, requested, today) {
  const p = data.profile
  const period = Object.hasOwn(PERIODS, requested) ? requested : 'week'
  const days = PERIODS[period]
  const from = addDays(today, -(days - 1))
  const previousFrom = addDays(from, -days)
  const previousTo = addDays(from, -1)
  const goal = dailyGoal(p)

  const kindOf = (c) => habitOf(data, c).kind
  const done = inRange(data, from, today).filter(isDone)
  const minutesFor = (...kinds) => done.filter((c) => kinds.includes(kindOf(c))).reduce((sum, c) => sum + c.duration_minutes, 0)
  const countFor = (...kinds) => done.filter((c) => kinds.includes(kindOf(c))).length
  const allMinutes = done.reduce((sum, c) => sum + c.duration_minutes, 0)
  const fullDays = Object.values(groupByDate(done)).filter((list) => isFullDay(list, goal)).length

  const reflections = inRange(data, from, today)
    .filter((c) => c.note)
    .sort((a, b) => byCreated(b, a))
    .slice(0, 5)
    .map((c) => ({ date: c.on_date, note: c.note }))

  const walk = minutesFor('walk')
  const wellbeing = {
    physical: {
      active_minutes: minutesFor('stretch', 'seated_stretch', 'walk'),
      stretches: countFor('stretch', 'seated_stretch'),
      walks: countFor('walk'),
      estimated_steps: walk * STEPS_PER_WALK_MINUTE,
    },
    hydration: { glasses: countFor('water') },
    eyes: { eye_breaks: countFor('rest_eyes'), minutes: minutesFor('rest_eyes') },
    mind: {
      mindful_pauses: done.length,
      breathing_breaks: countFor('breathe'),
      screen_free_minutes: allMinutes,
      reflections: reflections.length,
    },
  }

  const started = createdOn(p)
  const activeDays = new Set(done.map((c) => c.on_date)).size
  const workdays = datesBetween(from > started ? from : started, today).filter((d) => isWorkday(p, d)).length
  const consistency = {
    active_days: activeDays,
    workdays,
    percent: workdays === 0 ? 0 : Math.min(100, Math.max(0, Math.round((activeDays / workdays) * 100))),
  }

  const previous = inRange(data, previousFrom, previousTo).filter(isDone).length
  const trend = { previous_breaks: previous, change_percent: previous === 0 ? null : roundHalfAway(((done.length - previous) / previous) * 100) }

  const doneByDate = groupByDate(done)
  const series = datesBetween(from, today).map((date) => ({
    date,
    weekday: shortWeekday(date),
    done: (doneByDate[date] || []).length,
    goal: isWorkday(p, date) && date >= started ? goal : 0,
  }))

  // Friendly sentences, only about what went well.
  const highlights = []
  if (done.length) highlights.push(plural(done.length, 'You took {n} healthy break away from your screen.', 'You took {n} healthy breaks away from your screen.'))
  const active = wellbeing.physical.active_minutes
  if (active > 0) highlights.push(plural(active, 'You moved your body for {n} minute.', 'You moved your body for {n} minutes.'))
  const steps = wellbeing.physical.estimated_steps
  if (steps > 0) highlights.push(t('Your walks added roughly {n} steps.', { n: steps }))
  const glasses = wellbeing.hydration.glasses
  if (glasses > 0) highlights.push(plural(glasses, 'You drank {n} mindful glass of water.', 'You drank {n} mindful glasses of water.'))
  const eyes = wellbeing.eyes.eye_breaks
  if (eyes > 0) highlights.push(plural(eyes, 'You gave your eyes {n} screen break.', 'You gave your eyes {n} screen breaks.'))
  const breaths = wellbeing.mind.breathing_breaks
  if (breaths > 0) highlights.push(plural(breaths, 'You took {n} calming breathing break for your mind.', 'You took {n} calming breathing breaks for your mind.'))
  if (fullDays > 0) highlights.push(plural(fullDays, 'Pip grew into a fully grown, crowned apple on {n} day! 🍏', 'Pip grew into a fully grown, crowned apple on {n} days! 🍏'))
  if (trend.change_percent > 0) highlights.push(t(TREND[period], { n: trend.change_percent }))
  if (reflections.length) highlights.push(t('You took time to reflect on your day. Self-awareness is growth too.'))
  if (highlights.length === 0) highlights.push(t('Every day is a fresh seed. Your next break is a great place to start. 🌱'))

  return {
    period,
    from,
    to: today,
    totals: { breaks: done.length, minutes: allMinutes, full_days: fullDays },
    wellbeing,
    consistency,
    trend,
    series,
    reflections,
    highlights,
  }
}
