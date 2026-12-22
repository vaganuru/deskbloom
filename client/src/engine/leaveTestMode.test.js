import { setSimulatedTime } from '../lib/clock.js'
import { leaveTestMode } from './leaveTestMode.js'
import { addCheckIns, at, call, data, edit, setup } from './testHelpers.js'

const SNOOZE = 'mindful-minion-snooze-until'

beforeEach(() => {
  vi.useFakeTimers()
  at('2026-12-08T09:00:00')
  setup()
  edit((d) => {
    addCheckIns(d, d.habits[0], 1, { on_date: '2026-12-07', created_at: new Date('2026-12-07T10:00:00').toISOString() })
    // Breaks from the pretend clock: later today, and a whole day in the future.
    addCheckIns(d, d.habits[0], 1, { on_date: '2026-12-08', created_at: new Date('2026-12-08T16:00:00').toISOString() })
    addCheckIns(d, d.habits[0], 7, { on_date: '2026-12-10', created_at: new Date('2026-12-10T10:00:00').toISOString() })
    d.habits[0].minions_grown = 3
    d.habits[0].selected_on = '2026-12-10'
    d.habits[0].remind_at = new Date('2027-01-10T10:00:00').toISOString()
    d.profile.created_at = new Date('2026-12-10T09:00:00').toISOString()
  })
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

describe('leaveTestMode', () => {
  it('goes back to real time and drops only breaks from the future', () => {
    setSimulatedTime(new Date('2026-12-10T14:00:00'))
    localStorage.setItem(SNOOZE, new Date('2026-12-10T14:15:00').toISOString())
    vi.stubEnv('VITE_TEST_MODE', '0')
    leaveTestMode()
    expect(data().checkIns.map((c) => c.on_date)).toEqual(['2026-12-07'])
    expect(data().habits[0]).toMatchObject({ minions_grown: 2, selected_on: null, remind_at: null })
    expect(new Date(data().profile.created_at)).toEqual(new Date('2026-12-08T09:00:00'))
    expect(localStorage.getItem(SNOOZE)).toBeNull()
    expect(localStorage.getItem('mindful-minion-test-offset')).toBeNull()
    expect(call('GET', '/profile').today.date).toBe('2026-12-08')
  })

  it('tidies once, so a wrong computer clock later never costs real breaks', () => {
    vi.stubEnv('VITE_TEST_MODE', '0')
    leaveTestMode()
    at('2020-01-01T09:00:00')
    leaveTestMode()
    expect(data().checkIns).toHaveLength(1)
    // A backup from a tester build is tidied again.
    leaveTestMode({ restored: true })
    expect(data().checkIns).toHaveLength(0)
  })

  it('leaves testers and new devices alone', () => {
    vi.stubEnv('VITE_TEST_MODE', '1')
    leaveTestMode()
    expect(data().checkIns).toHaveLength(9)
    localStorage.clear()
    vi.stubEnv('VITE_TEST_MODE', '0')
    leaveTestMode()
    expect(data().profile).toBeNull()
  })
})
