// The app's API runs on the device: every call goes to the local engine, never the network.
import { api, ApiError, clearToken, getToken, request, setToken } from './api.js'

afterEach(() => vi.unstubAllGlobals())

describe('api', () => {
  it('stores the device token', () => {
    setToken('abc')
    expect(getToken()).toBe('abc')
    clearToken()
    expect(getToken()).toBeNull()
  })

  it('never uses the network', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await api.catalog()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('throws ApiError with readable messages', async () => {
    const error = await api.dashboard().catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 401, messages: ['Unknown device. Please set up Pip again.'] })
  })

  it('copies the body, so later changes to it are not saved', async () => {
    const habit = { kind: 'water' }
    const result = await request('/profile', { method: 'POST', body: { habit } })
    habit.kind = 'walk'
    setToken(result.device_token)
    expect((await api.dashboard()).habit.kind).toBe('water')
  })

  it('runs a whole day: onboarding, settings, a break, a note, a report and a reset', async () => {
    const created = await api.createProfile({ name: 'Tester 1', workdays: [0, 1, 2, 3, 4, 5, 6] }, { kind: 'water' })
    setToken(created.device_token)
    expect((await api.updateProfile({ snooze_minutes: 20 })).profile.snooze_minutes).toBe(20)
    expect((await api.updateHabit({ duration_minutes: 2 })).habit.duration_minutes).toBe(2)

    const skipped = await api.checkIn('skipped', 'Busy')
    expect((await api.addNote(skipped.check_in.id, 'Very busy')).check_in.note).toBe('Very busy')
    expect((await api.report('week')).reflections[0].note).toBe('Very busy')

    const soon = new Date(Date.now() + 3600_000).toISOString()
    expect((await api.remindAt(soon)).habit.remind_at).toBe(new Date(soon).toISOString())
    expect((await api.cancelReminder()).habit.remind_at).toBeNull()

    expect((await api.sampleHistory(5)).sample_days).toBeGreaterThan(0)
    expect((await api.resetToday()).today.done_count).toBe(0)
    expect(await api.deleteProfile()).toBeNull()
  })
})
