import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import Dashboard from './Dashboard.jsx'
import { catalog, dashboard, minion } from '../test/fixtures.js'

vi.mock('../lib/api.js', () => ({
  api: {
    checkIn: vi.fn(), addNote: vi.fn(), remindAt: vi.fn(), cancelReminder: vi.fn(), harvest: vi.fn(),
    updateProfile: vi.fn(), updateHabit: vi.fn(),
  },
}))
vi.mock('../lib/audio.js', () => ({
  playDone: vi.fn(), playLevelUp: vi.fn(), playCelebration: vi.fn(), startTaskMusic: vi.fn(() => vi.fn()),
}))
vi.mock('../lib/googleCalendar.js', () => ({
  calendarConfigured: vi.fn(() => true),
  connectCalendar: vi.fn(),
  fetchTodaysMeetings: vi.fn(),
  savedToken: vi.fn(() => null),
}))
vi.mock('../lib/notifications.js', () => ({
  askNotificationPermission: vi.fn().mockResolvedValue('granted'),
  notificationPermission: vi.fn(() => 'granted'),
  showNotification: vi.fn(),
  scheduleAt: vi.fn(() => vi.fn()),
}))

import { api } from '../lib/api.js'
import { playCelebration, playDone, playLevelUp } from '../lib/audio.js'
import { scheduleAt, showNotification } from '../lib/notifications.js'
import { calendarConfigured, connectCalendar, fetchTodaysMeetings, savedToken } from '../lib/googleCalendar.js'

function setup(data = dashboard()) {
  const onChange = vi.fn()
  const onReset = vi.fn()
  const utils = render(<Dashboard dashboard={data} catalog={catalog} onChange={onChange} onReset={onReset} />)
  return { ...utils, onChange, onReset }
}

beforeEach(() => {
  vi.clearAllMocks()
  scheduleAt.mockImplementation(() => vi.fn())
})

describe('Dashboard', () => {
  it('greets the user and shows the minion', () => {
    setup()
    expect(screen.getByText('Hi Tester 1!')).toBeInTheDocument()
    expect(screen.getByRole('img')).toHaveAttribute('data-stage', 'seed')
  })

  it('greets without a name', () => {
    const d = dashboard()
    d.profile.name = null
    setup(d)
    expect(screen.getByText('Hi there!')).toBeInTheDocument()
  })

  it('"I did it" plays the reward and the minion dances', async () => {
    api.checkIn.mockResolvedValue({ leveled_up: false, reached_max: false, minion: minion() })
    const { onChange } = setup()
    fireEvent.click(screen.getByText('✅ I did it'))
    await waitFor(() => expect(onChange).toHaveBeenCalled())
    expect(api.checkIn).toHaveBeenCalledWith('done')
    expect(playDone).toHaveBeenCalled()
    expect(screen.getByRole('img')).toHaveAttribute('data-animation', 'dance')
  })

  it('stays quiet on "I did it" when music is off', async () => {
    api.checkIn.mockResolvedValue({ leveled_up: false, reached_max: false })
    const d = dashboard()
    d.profile.music_enabled = false
    const { onChange } = setup(d)
    fireEvent.click(screen.getByText('✅ I did it'))
    await waitFor(() => expect(onChange).toHaveBeenCalled())
    expect(playDone).not.toHaveBeenCalled()
  })

  it('plays the level-up track when the minion grows a stage', async () => {
    api.checkIn.mockResolvedValue({ leveled_up: true, reached_max: false })
    setup()
    fireEvent.click(screen.getByText('✅ I did it'))
    await waitFor(() => expect(playLevelUp).toHaveBeenCalled())
    expect(screen.getByRole('img')).toHaveAttribute('data-animation', 'levelup')
  })

  it('celebrates with the ringtone at max and can plant a new seed', async () => {
    api.checkIn.mockResolvedValue({ leveled_up: true, reached_max: true })
    api.harvest.mockResolvedValue({ minion: minion() })
    const { onChange } = setup()
    fireEvent.click(screen.getByText('✅ I did it'))
    await screen.findByText(/Pip is fully grown/)
    expect(playCelebration).toHaveBeenCalled()
    fireEvent.click(screen.getByText('🌱 Plant a new seed'))
    await waitFor(() => expect(api.harvest).toHaveBeenCalled())
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(2))
    expect(screen.queryByText(/Pip is fully grown/)).not.toBeInTheDocument()
  })

  it('lets you celebrate again when already fully grown', () => {
    const d = dashboard({ minion: minion({ max: true, stage: 'minion', progress_percent: 100 }) })
    d.habit.minions_grown = 1
    setup(d)
    expect(screen.getByText('🏆 Minions grown: 1')).toBeInTheDocument()
    fireEvent.click(screen.getByText('🎉 Celebrate again'))
    expect(screen.getByText(/Pip is fully grown/)).toBeInTheDocument()
    fireEvent.click(screen.getByText('Stay with this minion'))
    expect(screen.queryByText(/Pip is fully grown/)).not.toBeInTheDocument()
  })

  it('"Not today" hugs, saves a note and schedules a reminder for tomorrow', async () => {
    api.checkIn.mockResolvedValue({ check_in: { id: 7 } })
    api.addNote.mockResolvedValue({})
    api.remindAt.mockResolvedValue({ habit: {} })
    const { onChange } = setup()

    fireEvent.click(screen.getByText('🙅 Not today'))
    await screen.findByText(/Rest is part of growing/)
    expect(api.checkIn).toHaveBeenCalledWith('skipped')
    expect(screen.getByRole('img')).toHaveAttribute('data-animation', 'hug')

    fireEvent.click(screen.getByText('Add a note'))
    fireEvent.change(screen.getByLabelText('What got in the way?'), { target: { value: 'Busy' } })
    fireEvent.click(screen.getByText('Save note'))
    await waitFor(() => expect(api.addNote).toHaveBeenCalledWith(7, 'Busy'))

    fireEvent.click(screen.getByText(/🔔 Remind me/))
    await waitFor(() => expect(api.remindAt).toHaveBeenCalled())
    const when = new Date(api.remindAt.mock.calls[0][0])
    expect(when.getHours()).toBe(10)
    expect(onChange).toHaveBeenCalledTimes(2)

    fireEvent.click(screen.getByText('Close'))
    expect(screen.queryByText(/Rest is part of growing/)).not.toBeInTheDocument()
  })

  it('on a Friday, offers to remind on Monday', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 11, 15, 0))
    api.checkIn.mockResolvedValue({ check_in: { id: 8 } })
    api.remindAt.mockResolvedValue({ habit: {} })
    setup()
    fireEvent.click(screen.getByText('🙅 Not today'))
    fireEvent.click(await screen.findByText('🔔 Remind me Monday at 10:00'))
    await waitFor(() => expect(api.remindAt).toHaveBeenCalled())
    expect(new Date(api.remindAt.mock.calls[0][0]).getDay()).toBe(1)
    vi.useRealTimers()
  })

  it('shows API errors', async () => {
    api.checkIn.mockRejectedValue(new Error('Today is already skipped'))
    setup()
    fireEvent.click(screen.getByText('🙅 Not today'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Today is already skipped')
  })

  it('snoozes and brings the reminder back later', () => {
    setup()
    fireEvent.click(screen.getByText('⏰ Snooze'))
    expect(screen.getByRole('status')).toHaveTextContent(/Snoozed/)
    const [when, fire] = scheduleAt.mock.calls.at(-1)
    expect(when.getTime() - Date.now()).toBeGreaterThan(14 * 60_000)
    act(() => fire())
    expect(screen.getByText(/Pip holds up a note/)).toBeInTheDocument()
    expect(showNotification).toHaveBeenCalled()
  })

  it('fires the "remind me tomorrow" notification and clears it', async () => {
    api.cancelReminder.mockResolvedValue({ habit: { remind_at: null } })
    const d = dashboard()
    d.habit.remind_at = new Date(Date.now() + 60_000).toISOString()
    const { onChange } = setup(d)
    expect(screen.getByText(/Reminder set for/)).toBeInTheDocument()
    const call = scheduleAt.mock.calls.find(([when]) => when.toISOString() === d.habit.remind_at)
    await act(async () => call[1]())
    expect(showNotification).toHaveBeenCalledWith(expect.stringContaining('Pip'), expect.stringContaining('drink water'))
    expect(api.cancelReminder).toHaveBeenCalled()
    expect(onChange).toHaveBeenCalled()
  })

  it('schedules the daily reminder only if the habit is still open today', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 9, 8, 0))
    setup()
    const daily = scheduleAt.mock.calls.find(([when]) => when.getHours() === 10)
    expect(daily).toBeTruthy()
    act(() => daily[1]())
    expect(screen.getByRole('alert')).toHaveTextContent(/Time for drink water/)

    scheduleAt.mockClear()
    setup(dashboard({ today: { workday: true, done_count: 1, skipped: false, checked_in: true } }))
    expect(scheduleAt).not.toHaveBeenCalled()

    vi.setSystemTime(new Date(2026, 11, 9, 12, 0))
    setup()
    expect(scheduleAt).not.toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('opens settings and saves profile and habit changes', async () => {
    api.updateHabit.mockResolvedValue({ habit: {} })
    api.updateProfile.mockResolvedValue({ profile: {} })
    const { onChange } = setup()
    fireEvent.click(screen.getByLabelText('Open settings'))
    fireEvent.change(screen.getByLabelText('Habit'), { target: { value: 'walk' } })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(api.updateProfile).toHaveBeenCalled())
    expect(api.updateHabit).toHaveBeenCalledWith({ kind: 'walk', duration_minutes: 5 })
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('returns to the dashboard on cancel and passes reset through', () => {
    const { onReset } = setup()
    fireEvent.click(screen.getByLabelText('Open settings'))
    fireEvent.click(screen.getByText('Start over'))
    fireEvent.click(screen.getByText('Yes, start over'))
    expect(onReset).toHaveBeenCalled()
    fireEvent.click(screen.getByText('Cancel'))
    expect(screen.getByText('✅ I did it')).toBeInTheDocument()
  })

  describe('reminder options', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 11, 9, 8, 0)) // Wednesday 08:00
    })
    afterEach(() => vi.useRealTimers())

    const withMode = (over) => {
      const d = dashboard()
      Object.assign(d.profile, over)
      return d
    }

    it('schedules every 90 minutes and shows the next one', () => {
      setup(withMode({ reminder_mode: 'interval' }))
      expect(screen.getByRole('note')).toHaveTextContent('every 90 minutes · next at 10:30')
      expect(scheduleAt).toHaveBeenCalledTimes(5)
    })

    it('schedules 3 times a day', () => {
      setup(withMode({ reminder_mode: 'times' }))
      expect(scheduleAt.mock.calls.map(([d]) => d.getHours())).toEqual([10, 13, 16])
    })

    it('stops reminding once checked in', () => {
      setup(dashboard({ today: { workday: true, done_count: 1, skipped: false, checked_in: true } }))
      expect(screen.queryByRole('note')).not.toBeInTheDocument()
    })

    it('says when no reminders are left today', () => {
      vi.setSystemTime(new Date(2026, 11, 9, 16, 50))
      setup()
      expect(screen.getByRole('note')).toHaveTextContent('no more reminders today')
    })

    it('connects Google Calendar and reminds after meetings', async () => {
      savedToken.mockReturnValue(null)
      connectCalendar.mockResolvedValue('tok')
      fetchTodaysMeetings.mockResolvedValue([{ title: 'Stand-up', end: new Date(2026, 11, 9, 9, 30) }])
      setup(withMode({ reminder_mode: 'after_meetings' }))

      savedToken.mockReturnValue('tok')
      fireEvent.click(screen.getByText('📅 Connect Google Calendar'))
      expect(await screen.findByText(/Google Calendar connected · 1 meeting today/)).toBeInTheDocument()
      await waitFor(() => expect(scheduleAt.mock.calls.some(([d]) => d.getHours() === 9 && d.getMinutes() === 35)).toBe(true))
    })

    it('shows calendar errors', async () => {
      savedToken.mockReturnValue('tok')
      fetchTodaysMeetings.mockRejectedValue(new Error('Google Calendar session expired. Please connect again.'))
      setup(withMode({ reminder_mode: 'after_meetings' }))
      expect(await screen.findByRole('alert')).toHaveTextContent(/expired/)
      expect(screen.getByText('📅 Connect Google Calendar')).toBeInTheDocument()
    })

    it('shows a refused connection', async () => {
      savedToken.mockReturnValue(null)
      connectCalendar.mockRejectedValue(new Error('access_denied'))
      setup(withMode({ reminder_mode: 'after_meetings' }))
      fireEvent.click(screen.getByText('📅 Connect Google Calendar'))
      expect(await screen.findByRole('alert')).toHaveTextContent('access_denied')
    })

    it('explains when Google Calendar is not set up', () => {
      savedToken.mockReturnValue(null)
      calendarConfigured.mockReturnValue(false)
      setup(withMode({ reminder_mode: 'after_meetings' }))
      expect(screen.getByText(/isn't set up for this app yet/)).toBeInTheDocument()
      calendarConfigured.mockReturnValue(true)
    })
  })
})
