import { describeReminders, reminderSchedule } from './reminders.js'
import { dashboard } from '../test/fixtures.js'

const base = dashboard().profile
const wed = (h, m = 0) => new Date(2026, 11, 9, h, m)
const hhmm = (dates) => dates.map((d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)

describe('reminderSchedule', () => {
  it('once a day', () => {
    expect(hhmm(reminderSchedule(base, wed(8)))).toEqual(['10:00'])
    expect(reminderSchedule(base, wed(11))).toEqual([])
  })

  it('3 times a day, sorted, only the ones still ahead', () => {
    const profile = { ...base, reminder_mode: 'times', reminder_times: ['16:00', '10:00', '13:00'] }
    expect(hhmm(reminderSchedule(profile, wed(8)))).toEqual(['10:00', '13:00', '16:00'])
    expect(hhmm(reminderSchedule(profile, wed(12)))).toEqual(['13:00', '16:00'])
  })

  it('every 90 minutes during working hours', () => {
    const profile = { ...base, reminder_mode: 'interval', reminder_interval_minutes: 90 }
    expect(hhmm(reminderSchedule(profile, wed(8)))).toEqual(['10:30', '12:00', '13:30', '15:00', '16:30'])
  })

  it('after meetings, with a buffer, ignoring meetings outside working hours', () => {
    const profile = { ...base, reminder_mode: 'after_meetings', meeting_buffer_minutes: 5 }
    const meetings = [{ end: wed(11) }, { end: wed(14, 30) }, { end: wed(18) }, { end: wed(11) }]
    expect(hhmm(reminderSchedule(profile, wed(8), meetings))).toEqual(['11:05', '14:35'])
  })

  it('after meetings falls back to the daily time when there are none', () => {
    const profile = { ...base, reminder_mode: 'after_meetings' }
    expect(hhmm(reminderSchedule(profile, wed(8), []))).toEqual(['10:00'])
  })

  it('never reminds on days off', () => {
    expect(reminderSchedule(base, new Date(2026, 11, 12, 8))).toEqual([])
  })
})

describe('describeReminders', () => {
  it('describes each mode', () => {
    expect(describeReminders(base)).toBe('once a day at 10:00')
    expect(describeReminders({ ...base, reminder_mode: 'times' })).toBe('at 10:00, 13:00, 16:00')
    expect(describeReminders({ ...base, reminder_mode: 'interval' })).toBe('every 90 minutes')
    expect(describeReminders({ ...base, reminder_mode: 'after_meetings' })).toBe('5 min after each meeting')
  })
})
