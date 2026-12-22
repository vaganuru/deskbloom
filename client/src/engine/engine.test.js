// The engine answers like the old Rails API did. These tests follow its request specs.
process.env.TZ = 'UTC'

import { setLanguage } from '../lib/i18n.js'
import { setSimulatedTime, useRealTime } from '../lib/clock.js'
import { clearToken, setToken } from './store.js'
import { addCheckIns, addHabit, at, call, data, edit, errorOf, setup } from './testHelpers.js'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  at('2026-12-09T12:00:00Z') // a Wednesday
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  useRealTime()
  setLanguage('en')
})

const main = () => data().habits.find((h) => h.active)

describe('catalog', () => {
  it('lists habits and stages without a profile', () => {
    const catalog = call('GET', '/catalog')
    expect(catalog.habits.map((h) => h.kind)).toEqual(expect.arrayContaining(['water', 'stretch', 'seated_stretch', 'breathe']))
    expect(catalog.habits[0]).toMatchObject({ kind: 'water', title: 'Drink water', durations: [1, 2, 3], default_duration: 1 })
    expect(catalog.stages.at(-1).key).toBe('minion')
    expect(catalog.test_mode).toBe(true)
  })

  it('answers in the chosen language', () => {
    setLanguage('fr')
    const catalog = call('GET', '/catalog')
    expect(catalog.habits.find((h) => h.kind === 'water').title).toBe("Boire de l'eau")
    expect(catalog.habits.find((h) => h.kind === 'stretch').steps[0]).toBe("Fais rouler tes épaules vers l'arrière 10 fois")
    expect(catalog.stages.at(-1).name).toBe('Pomme couronnée')
  })
})

describe('onboarding', () => {
  it('creates the profile and first habit and returns a device token', () => {
    const result = call('POST', '/profile', {
      profile: { name: 'Tester 1', workdays: [1, 2, 3], reminder_interval_minutes: 90 },
      habit: { kind: 'stretch', duration_minutes: 2 },
    })
    expect(result.device_token).toMatch(/^[0-9a-f]{32}$/)
    expect(result.habit).toMatchObject({ kind: 'stretch', duration_minutes: 2 })
    expect(result.profile.workdays).toEqual([1, 2, 3])
    expect(result.minion.stage).toBe('seed')
    expect(result.today.habit_locked).toBe(true)
    expect(data().habits).toHaveLength(1)
  })

  it("uses the habit's default duration", () => {
    expect(call('POST', '/profile', { habit: { kind: 'walk' } }).habit.duration_minutes).toBe(5)
  })

  it('rejects an unknown habit, bad hours and a missing habit', () => {
    expect(errorOf(() => call('POST', '/profile', { habit: { kind: 'juggling' } })).messages.join()).toMatch(/habit kind/i)
    expect(errorOf(() => call('POST', '/profile', { profile: { work_start: '18:00', work_end: '08:00' }, habit: { kind: 'water' } })).status).toBe(422)
    expect(errorOf(() => call('POST', '/profile', { profile: { name: 'x' } })).status).toBe(400)
    expect(data().profile).toBeNull()
  })
})

describe('with a profile', () => {
  beforeEach(() => setup())

  it('needs the device key', () => {
    clearToken()
    expect(errorOf(() => call('GET', '/profile')).status).toBe(401)
    setToken('wrong')
    const error = errorOf(() => call('GET', '/profile'))
    expect(error.status).toBe(401)
    expect(error.message).toBe('Unknown device. Please set up Pip again.')
    setLanguage('it')
    expect(errorOf(() => call('GET', '/profile')).message).toBe('Dispositivo sconosciuto. Configura di nuovo Pip.')
  })

  it('returns the dashboard', () => {
    const dash = call('GET', '/profile')
    expect(Object.keys(dash)).toEqual(expect.arrayContaining(['profile', 'habit', 'main_habit', 'rotation', 'minion', 'today', 'history', 'orchard']))
    expect(dash.history.days).toHaveLength(7)
    expect(dash.today).toMatchObject({ date: '2026-12-09', workday: true, goal: 7, done_count: 0, next_break_at: null })
  })

  it('translates the dashboard', () => {
    setLanguage('hi')
    const dash = call('GET', '/profile')
    expect(dash.minion.stage_name).toBe('सेब का बीज')
    expect(dash.habit.title).toBe('पानी पिएँ')
  })

  it('updates settings and rejects invalid ones', () => {
    const dash = call('PATCH', '/profile', { profile: { music_enabled: false, snooze_minutes: 30 } })
    expect(dash.profile).toMatchObject({ music_enabled: false, snooze_minutes: 30 })
    expect(errorOf(() => call('PATCH', '/profile', { profile: { snooze_minutes: 0 } })).messages).toEqual(['Snooze minutes must be in 1..240'])
    expect(data().profile.snooze_minutes).toBe(30)
  })

  it('saves reminder settings', () => {
    const dash = call('PATCH', '/profile', {
      profile: { reminder_interval_minutes: 45, remind_after_meetings: true, meeting_buffer_minutes: 10, sounds_enabled: false },
    })
    expect(dash.profile).toMatchObject({ reminder_interval_minutes: 45, daily_goal: 10, remind_after_meetings: true, meeting_buffer_minutes: 10, sounds_enabled: false })
    expect(errorOf(() => call('PATCH', '/profile', { profile: { reminder_interval_minutes: 30 } })).messages[0]).toMatch(/45, 60 or 90/)
  })

  it('checks every setting like a form', () => {
    const problems = (profile) => errorOf(() => call('PATCH', '/profile', { profile })).messages
    expect(problems({ companion_name: '' })).toContain("Companion name can't be blank")
    expect(problems({ companion_name: 'x'.repeat(31) })).toContain('Companion name is too long (maximum is 30 characters)')
    expect(problems({ name: 'x'.repeat(51) })).toContain('Name is too long (maximum is 50 characters)')
    expect(problems({ work_start: '9am' })).toContain('Work start must look like 09:00')
    expect(problems({ work_end: '25:00' })).toContain('Work end must look like 09:00')
    expect(problems({ snooze_minutes: 'abc' })).toContain('Snooze minutes is not a number')
    expect(problems({ snooze_minutes: 1.5 })).toContain('Snooze minutes must be an integer')
    expect(problems({ meeting_buffer_minutes: 61 })).toContain('Meeting buffer minutes must be in 0..60')
    expect(problems({ workdays: [] })).toContain('Workdays pick at least one day')
    expect(problems({ workdays: [7] })).toContain('Workdays must be day numbers from 0 (Sunday) to 6 (Saturday)')
    expect(problems({ work_start: '09:00', work_end: '09:30' })).toEqual(['Your working hours need to be longer than the reminder interval'])
    expect(problems({ mix_kinds: ['juggling'] })).toContain('Mix kinds can only use the habits on the list')
    expect(problems({ mix_kinds: ['stretch', 'walk', 'rest_eyes', 'breathe', 'seated_stretch'] })).toContain('Mix kinds can have at most 4 extra habits')
    expect(problems({ quiet_start: '12:00' })).toContain('Quiet hours need a start and an end')
    expect(problems({ quiet_start: 'noon', quiet_end: '13:00' })).toContain('Quiet hours must look like 12:30')
    expect(problems({ quiet_start: '13:00', quiet_end: '12:00' })).toContain('Quiet end should be after the quiet start')
  })

  it('accepts text forms of numbers, switches and days', () => {
    const dash = call('PATCH', '/profile', { profile: { snooze_minutes: '20', music_enabled: 'false', workdays: ['1', '2'], unknown: 'x' } })
    expect(dash.profile).toMatchObject({ snooze_minutes: 20, music_enabled: false, workdays: [1, 2] })
    expect(data().profile.unknown).toBeUndefined()
  })

  it('sets and clears the quick test wait in test mode only', () => {
    expect(call('PATCH', '/profile', { profile: { test_wait_minutes: 2 } }).profile).toMatchObject({ test_wait_minutes: 2, break_wait_minutes: 2 })
    expect(call('PATCH', '/profile', { profile: { test_wait_minutes: null } }).profile).toMatchObject({ test_wait_minutes: null, break_wait_minutes: 60 })
    expect(errorOf(() => call('PATCH', '/profile', { profile: { test_wait_minutes: 7 } })).status).toBe(422)

    vi.stubEnv('VITE_TEST_MODE', '0')
    call('PATCH', '/profile', { profile: { test_wait_minutes: 1 } })
    expect(data().profile.test_wait_minutes).toBeNull()
  })

  it('deletes all data', () => {
    expect(call('DELETE', '/profile')).toBeNull()
    expect(data()).toMatchObject({ profile: null, habits: [], checkIns: [] })
  })

  it('answers unknown requests with not found', () => {
    expect(errorOf(() => call('GET', '/nothing')).status).toBe(404)
  })
})

describe('check-ins', () => {
  beforeEach(() => setup())

  it("grows Pip on 'I did it'", () => {
    const result = call('POST', '/check_ins', { status: 'done' })
    expect(result).toMatchObject({ leveled_up: true, reached_max: false })
    expect(result.minion.stage).toBe('sprout')
    expect(result.today.done_count).toBe(1)
    expect(result.check_in).toMatchObject({ status: 'done', on_date: '2026-12-09', duration_minutes: 1 })
  })

  it('celebrates when every reminder of the day is done', () => {
    edit((d) => addCheckIns(d, d.habits[0], 6, { on_date: '2026-12-09', created_at: '2026-12-09T10:00:00.000Z' }))
    const result = call('POST', '/check_ins', { status: 'done' })
    expect(result.reached_max).toBe(true)
    expect(result.minion.max).toBe(true)
    expect(result.today.complete).toBe(true)
    expect(result.habit.minions_grown).toBe(1)
    expect(errorOf(() => call('POST', '/check_ins', { status: 'done' })).message).toMatch(/fully grown for today/)
  })

  it('skips the day with an optional note', () => {
    const result = call('POST', '/check_ins', { status: 'skipped', note: 'Not interested today' })
    expect(result.today.skipped).toBe(true)
    expect(result.minion.done).toBe(0)
    expect(result.check_in.duration_minutes).toBe(0)
    expect(errorOf(() => call('POST', '/check_ins', { status: 'skipped' })).status).toBe(422)
  })

  it('rejects an unknown status, a missing status and a too-long note', () => {
    expect(errorOf(() => call('POST', '/check_ins', { status: 'maybe' })).messages).toEqual(['Status is not included in the list'])
    expect(errorOf(() => call('POST', '/check_ins', {})).status).toBe(400)
    expect(errorOf(() => call('POST', '/check_ins', { status: 'skipped', note: 'x'.repeat(501) })).status).toBe(422)
  })

  it('needs an active habit', () => {
    edit((d) => (d.habits[0].active = false))
    expect(errorOf(() => call('POST', '/check_ins', { status: 'done' })).status).toBe(404)
  })

  it('adds a reflection note', () => {
    const { check_in } = call('POST', '/check_ins', { status: 'skipped' })
    expect(call('PATCH', `/check_ins/${check_in.id}`, { note: 'Back-to-back calls' }).check_in.note).toBe('Back-to-back calls')
    expect(data().checkIns[0].note).toBe('Back-to-back calls')
    expect(errorOf(() => call('PATCH', `/check_ins/${check_in.id}`, { note: 'x'.repeat(501) })).status).toBe(422)
    expect(errorOf(() => call('PATCH', `/check_ins/${check_in.id}`, { note: '' })).status).toBe(400)
    expect(errorOf(() => call('PATCH', '/check_ins/999', { note: 'hi' })).status).toBe(404)
  })

  it('lists recent check-ins, newest first', () => {
    edit((d) => {
      addCheckIns(d, d.habits[0], 1, { on_date: '2026-12-07', created_at: '2026-12-07T10:00:00.000Z' })
      addCheckIns(d, d.habits[0], 1, { on_date: '2026-12-08', created_at: '2026-12-08T10:00:00.000Z' })
    })
    expect(call('GET', '/check_ins').check_ins.map((c) => c.on_date)).toEqual(['2026-12-08', '2026-12-07'])
  })

  it("grows with every reminder, then rests after 'Not today'", () => {
    let result
    for (let i = 0; i < 3; i++) {
      result = call('POST', '/check_ins', { status: 'done' })
      at(new Date(Date.now() + 3600_000).toISOString())
    }
    expect(result.today).toMatchObject({ done_count: 3, goal: 7, checked_in: true, complete: false })
    expect(result.minion.stage).toBe('sapling')
    call('POST', '/check_ins', { status: 'skipped' })
    expect(errorOf(() => call('POST', '/check_ins', { status: 'done' })).message).toMatch(/resting today/)
  })

  it('keeps the next break closed until the reminder interval has passed', () => {
    call('PATCH', '/profile', { profile: { reminder_interval_minutes: 45 } })
    expect(call('POST', '/check_ins', { status: 'done' }).today.next_break_at).toBe('2026-12-09T12:45:00.000Z')
    at('2026-12-09T12:44:00Z')
    expect(errorOf(() => call('POST', '/check_ins', { status: 'done' })).message).toBe(
      'Pip is still growing from your last break. Your next break opens at 12:45.',
    )
    at('2026-12-09T12:45:00Z')
    expect(call('GET', '/profile').today.next_break_at).toBeNull()
    expect(call('POST', '/check_ins', { status: 'done' }).today.done_count).toBe(2)
  })

  it('times the wait from the pretend clock', () => {
    setSimulatedTime(new Date('2026-12-09T15:00:00Z'))
    expect(call('POST', '/check_ins', { status: 'done' }).today.next_break_at).toBe('2026-12-09T16:00:00.000Z')
  })

  it('lets testers shorten the wait to a minute, only in test mode', () => {
    call('PATCH', '/profile', { profile: { test_wait_minutes: 1 } })
    const result = call('POST', '/check_ins', { status: 'done' })
    expect(result.today.next_break_at).toBe('2026-12-09T12:01:00.000Z')
    expect(result.profile).toMatchObject({ break_wait_minutes: 1, test_wait_minutes: 1 })

    vi.stubEnv('VITE_TEST_MODE', '0')
    const real = call('GET', '/profile')
    expect(real.today.next_break_at).toBe('2026-12-09T13:00:00.000Z')
    expect(real.profile.test_wait_minutes).toBeNull()
  })

  it('is closed on days off', () => {
    at('2026-12-12T12:00:00Z') // Saturday
    expect(errorOf(() => call('POST', '/check_ins', { status: 'done' })).message).toMatch(/day off/)
  })
})

describe('habits', () => {
  beforeEach(() => {
    at('2026-12-08T12:00:00Z')
    setup()
    at('2026-12-09T12:00:00Z')
  })

  it('changes the duration and rejects an invalid one', () => {
    expect(call('PATCH', '/habit', { habit: { duration_minutes: 3 } }).habit.duration_minutes).toBe(3)
    expect(errorOf(() => call('PATCH', '/habit', { habit: { duration_minutes: 0 } })).messages).toEqual(['Duration minutes must be in 1..60'])
    expect(errorOf(() => call('PATCH', '/habit', {})).status).toBe(400)
  })

  it('switches habit and keeps old check-ins and the count of grown days', () => {
    edit((d) => {
      d.habits[0].minions_grown = 4
      addCheckIns(d, d.habits[0], 1, { on_date: '2026-12-08' })
    })
    const result = call('PATCH', '/habit', { habit: { kind: 'walk' } })
    expect(result.habit).toMatchObject({ kind: 'walk', duration_minutes: 5, minions_grown: 4 })
    const old = data().habits.find((h) => h.kind === 'water')
    expect(old.active).toBe(false)
    expect(data().checkIns.filter((c) => c.habit_id === old.id)).toHaveLength(1)
  })

  it('keeps a habit for the day it was picked, then allows a change the next day', () => {
    edit((d) => (d.habits[0].selected_on = '2026-12-09'))
    expect(errorOf(() => call('PATCH', '/habit', { habit: { kind: 'walk' } })).message).toBe(
      'You picked Drink water today. You can change your habit tomorrow.',
    )
    expect(call('GET', '/profile').today.habit_locked).toBe(true)
    expect(call('PATCH', '/habit', { habit: { duration_minutes: 2 } }).habit.duration_minutes).toBe(2)

    at('2026-12-10T12:00:00Z')
    const result = call('PATCH', '/habit', { habit: { kind: 'walk' } })
    expect(result.habit.kind).toBe('walk')
    expect(result.today.habit_locked).toBe(true)
    expect(main().selected_on).toBe('2026-12-10')
  })

  it("allows switching after today's breaks and keeps today's growth", () => {
    edit((d) => addCheckIns(d, d.habits[0], 3, { on_date: '2026-12-09', created_at: '2026-12-09T10:00:00.000Z' }))
    const result = call('PATCH', '/habit', { habit: { kind: 'walk' } })
    expect(result.today.done_count).toBe(3)
    expect(result.minion.stage).toBe('sapling')
    const next = call('POST', '/check_ins', { status: 'done' })
    expect(next.today.done_count).toBe(4)
    expect(next.minion.stage).toBe('blossom')
  })

  it('rejects switching to an unknown habit', () => {
    expect(errorOf(() => call('PATCH', '/habit', { habit: { kind: 'juggling' } })).status).toBe(422)
    expect(main().kind).toBe('water')
  })
})

describe('reminders', () => {
  beforeEach(() => setup())

  it('schedules a reminder for tomorrow and cancels it', () => {
    const result = call('POST', '/habit/reminder', { remind_at: '2026-12-10T10:00:00Z' })
    expect(result.habit.remind_at).toBe('2026-12-10T10:00:00.000Z')
    expect(call('DELETE', '/habit/reminder').habit.remind_at).toBeNull()
    expect(main().remind_at).toBeNull()
  })

  it('rejects times in the past, too far ahead, or not a date', () => {
    for (const value of ['2026-12-09T11:00:00Z', '2026-12-17T13:00:00Z', 'not a date', '2026-13-45T99:00']) {
      expect(errorOf(() => call('POST', '/habit/reminder', { remind_at: value })).status).toBe(422)
    }
    expect(errorOf(() => call('POST', '/habit/reminder', {})).status).toBe(400)
  })

  it('only reminds on workdays', () => {
    expect(errorOf(() => call('POST', '/habit/reminder', { remind_at: '2026-12-12T10:00:00Z' })).message).toMatch(/workdays/)
  })

  it('a done break clears the reminder', () => {
    call('POST', '/habit/reminder', { remind_at: '2026-12-10T10:00:00Z' })
    expect(call('POST', '/check_ins', { status: 'done' }).habit.remind_at).toBeNull()
  })
})

describe('daily mix and quiet hours', () => {
  beforeEach(() => {
    at('2026-12-09T10:00:00Z')
    setup()
  })

  it('sets the mix and quiet hours', () => {
    const dash = call('PATCH', '/profile', { profile: { mix_kinds: ['stretch', 'seated_stretch'], quiet_start: '12:00', quiet_end: '13:00' } })
    expect(dash.profile).toMatchObject({ mix_kinds: ['stretch', 'seated_stretch'], quiet_start: '12:00', quiet_end: '13:00' })
    expect(dash.rotation.map((h) => h.kind)).toEqual(['water', 'stretch', 'seated_stretch'])
    expect(dash.profile.reminder_slots).not.toContain('12:00')
    expect(dash.profile.daily_goal).toBe(6)

    const cleared = call('PATCH', '/profile', { profile: { mix_kinds: [], quiet_start: '', quiet_end: '' } })
    expect(cleared.profile).toMatchObject({ mix_kinds: [], quiet_start: null, quiet_end: null })
  })

  it('leaves out the main habit and repeats in the mix', () => {
    const dash = call('PATCH', '/profile', { profile: { mix_kinds: ['water', 'walk', 'walk'] } })
    expect(dash.profile.mix_kinds).toEqual(['walk'])
  })

  it('moves on to the next habit after each break and counts the day on the main habit', () => {
    call('PATCH', '/profile', { profile: { mix_kinds: ['seated_stretch'], work_start: '09:00', work_end: '12:00' } }) // 2 breaks a day
    expect(call('GET', '/profile').habit.kind).toBe('water')

    const first = call('POST', '/check_ins', { status: 'done' })
    expect(first.habit).toMatchObject({ kind: 'seated_stretch', title: 'Seated stretch' })
    expect(first.main_habit.kind).toBe('water')

    at('2026-12-09T12:00:00Z')
    const second = call('POST', '/check_ins', { status: 'done' })
    expect(second.reached_max).toBe(true)
    const d = data()
    expect(d.checkIns.map((c) => d.habits.find((h) => h.id === c.habit_id).kind).sort()).toEqual(['seated_stretch', 'water'])
    expect(main().minions_grown).toBe(1)
    expect(second.habit.minions_grown).toBe(1)
  })

  it('reuses the same habit of the mix', () => {
    call('PATCH', '/profile', { profile: { mix_kinds: ['walk'] } })
    call('GET', '/profile')
    call('GET', '/profile')
    expect(data().habits.filter((h) => h.kind === 'walk')).toHaveLength(1)
  })

  it('counts seated stretches as stretches in the report', () => {
    edit((d) => addCheckIns(d, addHabit(d, { kind: 'seated_stretch', duration_minutes: 2 }), 1, { on_date: '2026-12-09' }))
    expect(call('GET', '/report?period=day').wellbeing.physical).toMatchObject({ stretches: 1, active_minutes: 2 })
  })
})

describe('test mode', () => {
  beforeEach(() => {
    at('2026-12-09T08:00:00Z')
    setup()
    at('2026-12-09T12:00:00Z')
  })

  it('pretends it is another day: check-ins land on that day', () => {
    setSimulatedTime(new Date('2026-12-14T10:15:00Z')) // Monday
    const result = call('POST', '/check_ins', { status: 'done' })
    expect(result.today.date).toBe('2026-12-14')
    expect(result.check_in.on_date).toBe('2026-12-14')
  })

  it('pretends it is the weekend, and checks reminders against the pretend time', () => {
    setSimulatedTime(new Date('2026-12-12T10:00:00Z'))
    expect(errorOf(() => call('POST', '/check_ins', { status: 'done' })).message).toMatch(/day off/)
    setSimulatedTime(new Date('2026-12-14T16:00:00Z'))
    expect(call('POST', '/habit/reminder', { remind_at: '2026-12-15T10:00:00Z' }).habit.remind_at).toBe('2026-12-15T10:00:00.000Z')
  })

  it('adds sample history for past workdays and backdates the profile', () => {
    const result = call('POST', '/test_mode/sample_history', { days: 30 })
    expect(result.sample_days).toBe(22) // Mon 9 Nov to Tue 8 Dec, workdays only
    const d = data()
    expect(d.checkIns.filter((c) => c.on_date === '2026-12-09')).toHaveLength(0)
    expect(d.checkIns.filter((c) => c.on_date === '2026-12-06')).toHaveLength(0) // Sunday
    expect(d.profile.created_at.slice(0, 10)).toBe('2026-11-09')
    expect(d.checkIns.some((c) => c.status === 'skipped' && c.note)).toBe(true)

    const report = call('GET', '/report?period=month')
    expect(report.totals.breaks).toBeGreaterThan(0)
    expect(report.consistency.workdays).toBeGreaterThan(15)
    expect(call('GET', '/profile').orchard.total).toBe(main().minions_grown)

    expect(call('POST', '/test_mode/sample_history', { days: 30 }).sample_days).toBe(0)
  })

  it('keeps the number of sample days between 1 and 90', () => {
    expect(call('POST', '/test_mode/sample_history', { days: 'lots' }).sample_days).toBe(1) // 1 day: Tuesday the 8th
    expect(data().checkIns.every((c) => c.on_date === '2026-12-08')).toBe(true)
    expect(call('POST', '/test_mode/sample_history', { days: 500 }).sample_days).toBeGreaterThan(22)
  })

  it('resets today', () => {
    edit((d) => {
      addCheckIns(d, d.habits[0], 3, { on_date: '2026-12-09' })
      addCheckIns(d, d.habits[0], 1, { on_date: '2026-12-08' })
      d.habits[0].remind_at = '2026-12-10T10:00:00.000Z'
    })
    const result = call('DELETE', '/test_mode/today')
    expect(result.today.done_count).toBe(0)
    expect(data().checkIns).toHaveLength(1)
    expect(main().remind_at).toBeNull()
  })

  it('is closed when test mode is off', () => {
    vi.stubEnv('VITE_TEST_MODE', '0')
    expect(call('GET', '/catalog').test_mode).toBe(false)
    expect(errorOf(() => call('POST', '/test_mode/sample_history')).status).toBe(404)
    expect(errorOf(() => call('DELETE', '/test_mode/today')).status).toBe(404)
    vi.stubEnv('VITE_TEST_MODE', '1')
    expect(call('GET', '/catalog').test_mode).toBe(true)
  })
})

describe('reports', () => {
  // Reminders at 10:00 and 11:00: a goal of 2 breaks a day.
  let ids
  beforeEach(() => {
    at('2026-10-10T12:00:00Z') // signed up 60 days earlier
    setup({ profile: { work_start: '09:00', work_end: '11:30' }, habit: { kind: 'rest_eyes', duration_minutes: 2 } })
    at('2026-12-09T12:00:00Z')
    edit((d) => {
      const eyes = d.habits[0]
      const stretch = addHabit(d, { kind: 'stretch', duration_minutes: 3 })
      const walk = addHabit(d, { kind: 'walk', duration_minutes: 10 })
      const water = addHabit(d, { kind: 'water', duration_minutes: 1 })
      addCheckIns(d, stretch, 2, { on_date: '2026-12-09' }) // a full day today
      addCheckIns(d, walk, 1, { on_date: '2026-12-08' })
      addCheckIns(d, water, 1, { on_date: '2026-12-07' })
      addCheckIns(d, eyes, 1, { on_date: '2026-12-04' })
      addCheckIns(d, eyes, 1, { on_date: '2026-12-03', status: 'skipped', note: 'Back-to-back calls' })
      addCheckIns(d, water, 2, { on_date: '2026-11-19' }) // in the month only
      addCheckIns(d, water, 1, { on_date: '2026-11-30' }) // the week before
      ids = { water }
    })
  })

  it('reports the day', () => {
    const r = call('GET', '/report?period=day')
    expect(r).toMatchObject({ period: 'day', from: '2026-12-09', to: '2026-12-09' })
    expect(r.totals).toEqual({ breaks: 2, minutes: 6, full_days: 1 })
    expect(r.wellbeing.physical).toMatchObject({ active_minutes: 6, stretches: 2 })
    expect(r.series).toHaveLength(1)
  })

  it('reports the week with wellbeing areas and positive highlights', () => {
    const r = call('GET', '/report?period=week')
    expect(r.totals).toEqual({ breaks: 5, minutes: 19, full_days: 1 })
    expect(r.wellbeing.physical).toMatchObject({ active_minutes: 16, walks: 1, estimated_steps: 1000 })
    expect(r.wellbeing.hydration).toEqual({ glasses: 1 })
    expect(r.wellbeing.eyes).toEqual({ eye_breaks: 1, minutes: 2 })
    expect(r.wellbeing.mind).toMatchObject({ mindful_pauses: 5, reflections: 1 })
    expect(r.consistency).toEqual({ active_days: 4, workdays: 5, percent: 80 })
    expect(r.trend).toEqual({ previous_breaks: 1, change_percent: 400 })
    expect(r.series.map((d) => d.goal)).toEqual([2, 2, 0, 0, 2, 2, 2])
    expect(r.reflections).toEqual([{ date: '2026-12-03', note: 'Back-to-back calls' }])
    const text = r.highlights.join(' ')
    for (const part of ['5 healthy breaks', 'moved your body for 16 minutes', '1000 steps', '1 mindful glass of water', '1 screen break.', '1 day!', '400% more', 'reflect']) {
      expect(text).toContain(part)
    }
    expect(text).not.toMatch(/fail|missed/i)
  })

  it('counts breathing breaks for the mind', () => {
    edit((d) => addCheckIns(d, addHabit(d, { kind: 'breathe', duration_minutes: 1 }), 2, { on_date: '2026-12-08' }))
    const r = call('GET', '/report?period=week')
    expect(r.wellbeing.mind.breathing_breaks).toBe(2)
    expect(r.highlights.join(' ')).toContain('2 calming breathing breaks')
  })

  it('reports the month and falls back to the week', () => {
    const r = call('GET', '/report?period=month')
    expect(r.totals.breaks).toBe(8)
    expect(r.series).toHaveLength(30)
    expect(call('GET', '/report?period=year').period).toBe('week')
    expect(call('GET', '/report').period).toBe('week')
  })

  it('shows a falling trend without a highlight', () => {
    edit((d) => addCheckIns(d, ids.water, 9, { on_date: '2026-11-30' }))
    const r = call('GET', '/report?period=week')
    expect(r.trend.change_percent).toBe(-50)
    expect(r.highlights.join(' ')).not.toContain('% more')
  })

  it('translates highlights', () => {
    setLanguage('de')
    expect(call('GET', '/report?period=day').highlights[0]).toMatch(/Pause/)
  })
})

describe('reports for a new profile', () => {
  it('stays encouraging when nothing happened yet', () => {
    setup()
    const r = call('GET', '/report?period=week')
    expect(r.totals.breaks).toBe(0)
    expect(r.trend.change_percent).toBeNull()
    expect(r.consistency).toMatchObject({ workdays: 1, percent: 0 })
    expect(r.highlights).toEqual(['Every day is a fresh seed. Your next break is a great place to start. 🌱'])
    expect(r.series.map((d) => d.goal)).toEqual([0, 0, 0, 0, 0, 0, 7])
  })

  it('handles no workdays yet', () => {
    setup({ profile: { workdays: [0] } })
    expect(call('GET', '/report?period=day').consistency.percent).toBe(0)
  })

  it('uses singular words for one break', () => {
    setup()
    call('POST', '/check_ins', { status: 'done' })
    expect(call('GET', '/report?period=day').highlights[0]).toContain('1 healthy break ')
  })
})

describe('week history', () => {
  beforeEach(() => {
    at('2026-11-09T12:00:00Z')
    setup({ profile: { work_start: '09:00', work_end: '12:00' } }) // goal 2
    at('2026-12-09T12:00:00Z')
  })

  it('labels each of the last seven days', () => {
    edit((d) => {
      addCheckIns(d, d.habits[0], 2, { on_date: '2026-12-08' })
      addCheckIns(d, d.habits[0], 1, { on_date: '2026-12-07', status: 'skipped' })
      addCheckIns(d, d.habits[0], 1, { on_date: '2026-12-03' })
    })
    const history = call('GET', '/profile').history
    const byDate = Object.fromEntries(history.days.map((day) => [day.date, day]))
    expect(byDate['2026-12-08']).toMatchObject({ status: 'done', done_count: 2, goal: 2, weekday: 'Tue' })
    expect(byDate['2026-12-07'].status).toBe('skipped')
    expect(byDate['2026-12-06'].status).toBe('rest') // Sunday
    expect(byDate['2026-12-04'].status).toBe('not_today') // Friday, no answer
    expect(byDate['2026-12-03'].status).toBe('partial') // 1 of 2
    expect(byDate['2026-12-09'].status).toBe('today')
    expect(history).toMatchObject({ days_done: 1, total_done: 3 })
  })

  it('does not count days before sign-up', () => {
    edit((d) => (d.profile.created_at = '2026-12-09T08:00:00.000Z'))
    expect(call('GET', '/profile').history.days.map((day) => day.status)).not.toContain('not_today')
  })

  it('copes with no habit', () => {
    edit((d) => (d.habits[0].active = false))
    const dash = call('GET', '/profile')
    expect(dash.history.days.map((day) => day.status).every((s) => ['rest', 'today'].includes(s))).toBe(true)
    expect(dash).toMatchObject({ habit: null, main_habit: null, minion: null, rotation: [] })
  })
})

describe('orchard', () => {
  beforeEach(() => setup({ profile: { work_start: '09:00', work_end: '12:00' }, habit: { kind: 'stretch', duration_minutes: 3 } })) // goal 2

  it('is empty before the first full day', () => {
    expect(call('GET', '/profile').orchard).toEqual({ total: 0, trees: [] })
  })

  it('plants one tree for each day Pip fully grew, newest first', () => {
    edit((d) => {
      const stretch = d.habits[0]
      addCheckIns(d, stretch, 2, { on_date: '2026-12-07' })
      addCheckIns(d, stretch, 3, { on_date: '2026-12-08' })
      addCheckIns(d, stretch, 1, { on_date: '2026-12-09' })
      addCheckIns(d, stretch, 1, { on_date: '2026-12-06', status: 'skipped' })
    })
    expect(call('GET', '/profile').orchard).toEqual({
      total: 2,
      trees: [
        { date: '2026-12-08', kind: 'stretch', emoji: '🤸', breaks: 3 },
        { date: '2026-12-07', kind: 'stretch', emoji: '🤸', breaks: 2 },
      ],
    })
  })

  it('shows the latest 60 trees but counts them all', () => {
    edit((d) => {
      for (let day = 1; day <= 61; day++) {
        const date = new Date(Date.UTC(2026, 9, day)).toISOString().slice(0, 10)
        addCheckIns(d, d.habits[0], 2, { on_date: date })
      }
    })
    const { orchard } = call('GET', '/profile')
    expect(orchard.total).toBe(61)
    expect(orchard.trees).toHaveLength(60)
    expect(orchard.trees[0].date).toBe('2026-11-30')
  })
})

describe('saved data', () => {
  it('starts empty when the saved data is broken', () => {
    localStorage.setItem('deskbloom-data', '{broken')
    expect(data()).toMatchObject({ profile: null, habits: [], checkIns: [], nextId: 1 })
    localStorage.setItem('deskbloom-data', '"text"')
    expect(data().profile).toBeNull()
  })

  it('only writes when something changed', () => {
    setup()
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    call('GET', '/catalog')
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('fully grown days', () => {
  const fullDay = (day) => {
    for (let hour = 10; hour < 17; hour++) {
      at(`2026-12-${day}T${hour}:00:00`)
      call('POST', '/check_ins', { status: 'done' })
    }
  }

  it('stay when the interval changes later', () => {
    at('2026-12-08T09:00:00')
    setup()
    fullDay('08')
    at('2026-12-09T09:00:00')
    const after = call('PATCH', '/profile', { profile: { reminder_interval_minutes: 45 } })
    expect(after.today.goal).toBe(10)
    expect(after.orchard.total).toBe(1)
    expect(after.history.days_done).toBe(1)
    expect(call('GET', '/report?period=week').totals.full_days).toBe(1)
  })

  it('count once, even when a new interval asks for more breaks the same day', () => {
    at('2026-12-08T09:00:00')
    setup()
    fullDay('08')
    call('PATCH', '/profile', { profile: { reminder_interval_minutes: 45 } })
    for (const hour of [18, 19, 20]) {
      at(`2026-12-08T${hour}:00:00`)
      call('POST', '/check_ins', { status: 'done' })
    }
    const { habit, minion, orchard } = call('GET', '/profile')
    expect(minion.max).toBe(true)
    expect(habit.minions_grown).toBe(1)
    expect(orchard.total).toBe(1)
  })
})

describe('corner cases of the clock', () => {
  it('does not lock the next break when the clock was set back', () => {
    at('2026-12-08T16:00:00')
    setup()
    call('POST', '/check_ins', { status: 'done' })
    at('2026-12-08T10:00:00')
    expect(call('GET', '/profile').today.next_break_at).toBeNull()
  })

  it('sets a reminder a week ahead for someone with one workday', () => {
    at('2026-12-08T09:00:00')
    setup({ profile: { workdays: [2] } })
    const at10 = new Date('2026-12-15T10:00:00').toISOString()
    expect(call('POST', '/habit/reminder', { remind_at: at10 }).habit.remind_at).toBe(at10)
  })
})
