import { atTime, formatClock, isWithinWorkHours, tomorrowAt } from './time.js'

describe('time helpers', () => {
  const wed = new Date(2026, 11, 9, 11, 0) // Wednesday 11:00

  it('builds a date at a given clock time', () => {
    const d = atTime('10:30', wed)
    expect([d.getHours(), d.getMinutes(), d.getDate()]).toEqual([10, 30, 9])
  })

  it('finds tomorrow at a time', () => {
    const d = tomorrowAt('10:00', wed)
    expect([d.getDate(), d.getHours()]).toEqual([10, 10])
  })

  it('knows working hours', () => {
    const profile = { workdays: [1, 2, 3, 4, 5], work_start: '09:00', work_end: '17:00' }
    expect(isWithinWorkHours(profile, wed)).toBe(true)
    expect(isWithinWorkHours(profile, new Date(2026, 11, 9, 18, 0))).toBe(false)
    expect(isWithinWorkHours(profile, new Date(2026, 11, 6, 11, 0))).toBe(false) // Sunday
  })

  it('formats a countdown', () => {
    expect(formatClock(125)).toBe('2:05')
    expect(formatClock(-3)).toBe('0:00')
  })
})

import { dayLabel, nextWorkdayAt, reminderInWorkHours } from './time.js'

describe('workday helpers', () => {
  const weekdays = [1, 2, 3, 4, 5]

  it('finds the next workday, skipping the weekend', () => {
    const fri = new Date(2026, 11, 11, 15, 0)
    const next = nextWorkdayAt('10:00', weekdays, fri)
    expect([next.getDay(), next.getDate(), next.getHours()]).toEqual([1, 14, 10]) // Monday
    expect(dayLabel(next, fri)).toBe('Monday')
  })

  it('says "tomorrow" when the next workday is tomorrow', () => {
    const wed = new Date(2026, 11, 9, 15, 0)
    expect(dayLabel(nextWorkdayAt('10:00', weekdays, wed), wed)).toBe('tomorrow')
  })

  it('falls back to tomorrow with no workdays', () => {
    const wed = new Date(2026, 11, 9, 15, 0)
    expect(nextWorkdayAt('10:00', [], wed).getDate()).toBe(10)
  })

  it('checks the reminder is inside working hours', () => {
    expect(reminderInWorkHours({ work_start: '09:00', work_end: '17:00', reminder_time: '10:00' })).toBe(true)
    expect(reminderInWorkHours({ work_start: '09:00', work_end: '17:00', reminder_time: '17:00' })).toBe(false)
  })
})
