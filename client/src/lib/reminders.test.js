import { describeReminders, reminderSchedule, reminderSlots, scheduleReminders } from './reminders.js'
import { dashboard } from '../test/fixtures.js'

const base = dashboard().profile
const wed = (h, m = 0) => new Date(2026, 11, 9, h, m)
const hhmm = (dates) => dates.map((d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)

describe('reminderSlots', () => {
  it('spreads reminders across a 9-to-5 day', () => {
    expect(reminderSlots('09:00', '17:00', 45)).toHaveLength(10)
    expect(reminderSlots('09:00', '17:00', 60)).toEqual(['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'])
    expect(reminderSlots('09:00', '17:00', 90)).toEqual(['10:30', '12:00', '13:30', '15:00', '16:30'])
    expect(reminderSlots('09:00', '09:30', 60)).toEqual([])
  })
})

describe('reminderSchedule', () => {
  it('reminds at the slots still ahead today', () => {
    expect(hhmm(reminderSchedule(base, wed(8)))).toEqual(['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'])
    expect(hhmm(reminderSchedule(base, wed(14, 30)))).toEqual(['15:00', '16:00'])
    expect(reminderSchedule(base, wed(17))).toEqual([])
  })

  it('after a break, starts from when the next break opens', () => {
    expect(hhmm(reminderSchedule(base, wed(10, 5), [], wed(10, 50)))).toEqual(['10:50', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'])
    expect(hhmm(reminderSchedule(base, wed(10, 5), [], wed(11, 0)))).toEqual(['11:00', '12:00', '13:00', '14:00', '15:00', '16:00'])
  })

  it('adds a nudge after each meeting when switched on', () => {
    const profile = { ...base, remind_after_meetings: true, meeting_buffer_minutes: 5 }
    const meetings = [{ end: wed(11, 25) }, { end: wed(18) }, { end: wed(10, 55) }]
    expect(hhmm(reminderSchedule(profile, wed(10, 30), meetings))).toEqual(['11:00', '11:30', '12:00', '13:00', '14:00', '15:00', '16:00'])
  })

  it('ignores meetings when switched off', () => {
    expect(reminderSchedule(base, wed(15, 30), [{ end: wed(15, 40) }])).toHaveLength(1)
  })

  it('never reminds on days off', () => {
    expect(reminderSchedule(base, new Date(2026, 11, 12, 8))).toEqual([])
  })
})

describe('reminderSchedule outside working hours', () => {
  const p = { ...base, break_wait_minutes: 45 }

  it('reminds one wait after an evening or early break', () => {
    expect(hhmm(reminderSchedule(p, wed(17, 41), [], wed(18, 26)))).toEqual(['18:26'])
    expect(hhmm(reminderSchedule(p, wed(7, 30), [], wed(8, 15)))[0]).toBe('08:15')
  })

  it('stays quiet in the evening after a last break in working hours', () => {
    expect(reminderSchedule(p, wed(17, 1), [], wed(17, 15))).toEqual([])
  })

  it('reminds once, one wait after the app was opened in the evening', () => {
    expect(hhmm(reminderSchedule(p, wed(17, 40), [], null, wed(17, 40)))).toEqual(['18:25'])
    expect(reminderSchedule(p, wed(18, 25), [], null, wed(17, 40))).toEqual([])
    expect(reminderSchedule(p, wed(17, 40), [], null, new Date(2026, 11, 8, 17, 40))).toEqual([])
  })

  it('keeps quiet hours quiet after an "I did it" and after meetings', () => {
    const quiet = { ...p, quiet_start: '12:30', quiet_end: '13:30', reminder_slots: ['14:00'], remind_after_meetings: true }
    expect(hhmm(reminderSchedule(quiet, wed(12, 0), [{ end: wed(13, 0) }], wed(12, 45)))).toEqual(['14:00'])
  })

  it('leaves out reminders the computer slept through', () => {
    vi.useFakeTimers()
    vi.setSystemTime(wed(9, 30))
    const remind = vi.fn()
    const cancel = scheduleReminders([wed(10, 0), wed(11, 0), wed(14, 0)], remind)
    vi.setSystemTime(wed(13, 59))
    vi.advanceTimersByTime(90_000)
    expect(remind.mock.calls).toEqual([[wed(14, 0)]])
    cancel()
    vi.useRealTimers()
  })

  it('respects quiet hours, midnight and days off', () => {
    expect(reminderSchedule({ ...p, quiet_start: '18:00', quiet_end: '20:00' }, wed(17, 41), [], wed(18, 26))).toEqual([])
    expect(reminderSchedule(p, wed(23, 30), [], new Date(2026, 11, 10, 0, 15))).toEqual([])
    expect(reminderSchedule(p, new Date(2026, 11, 12, 18), [], null, new Date(2026, 11, 12, 17, 50))).toEqual([])
  })
})

describe('describeReminders', () => {
  it('describes the interval and meetings', () => {
    expect(describeReminders(base)).toBe('every 60 minutes')
    expect(describeReminders({ ...base, remind_after_meetings: true })).toBe('every 60 minutes and after meetings')
  })

  it('leaves out quiet hours', () => {
    expect(reminderSlots('09:00', '17:00', 60, '12:00', '13:30')).toEqual(['10:00', '11:00', '14:00', '15:00', '16:00'])
    expect(reminderSlots('09:00', '12:00', 60, '', '')).toEqual(['10:00', '11:00'])
  })
})
