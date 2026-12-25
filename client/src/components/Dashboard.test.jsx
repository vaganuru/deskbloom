import { useState } from 'react'
import { isSimulated, setSimulatedTime } from '../lib/clock.js'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import Dashboard from './Dashboard.jsx'
import { catalog, dashboard, minion, report } from '../test/fixtures.js'

vi.mock('../lib/api.js', () => ({
  api: {
    checkIn: vi.fn(), addNote: vi.fn(), remindAt: vi.fn(), cancelReminder: vi.fn(),
    updateProfile: vi.fn(), updateHabit: vi.fn(), report: vi.fn(), dashboard: vi.fn(),
  },
}))
vi.mock('../lib/audio.js', () => ({
  playGrow: vi.fn(), playBoop: vi.fn(), playLevelUp: vi.fn(), playCelebration: vi.fn(), playChime: vi.fn(), startTaskMusic: vi.fn(() => vi.fn()),
}))
vi.mock('../lib/googleCalendar.js', () => ({
  calendarAvailable: vi.fn(() => true),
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
import { playBoop, playCelebration, playChime, playGrow, playLevelUp } from '../lib/audio.js'
import { scheduleAt, showNotification } from '../lib/notifications.js'
import { calendarAvailable, connectCalendar, fetchTodaysMeetings, savedToken } from '../lib/googleCalendar.js'

function setup(data = dashboard()) {
  const onChange = vi.fn()
  const onReset = vi.fn()
  const utils = render(<Dashboard dashboard={data} catalog={catalog} onChange={onChange} onReset={onReset} />)
  return { ...utils, onChange, onReset }
}

const withProfile = (over) => {
  const d = dashboard()
  Object.assign(d.profile, over)
  return d
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.removeItem('mindful-minion-snooze-until')
  scheduleAt.mockImplementation(() => vi.fn())
  savedToken.mockReturnValue(null)
  calendarAvailable.mockReturnValue(true)
  // Not the first look after working hours, whatever the time is when the tests run.
  vi.spyOn(document, 'hasFocus').mockReturnValue(false)
})

describe('Dashboard', () => {
  it('greets the user and shows today\'s seed', () => {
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

  describe('opened after working hours', () => {
    const at = (h, m) => new Date(2026, 11, 9, h, m)
    let focused
    beforeEach(() => {
      focused = vi.spyOn(document, 'hasFocus').mockReturnValue(true)
      vi.useFakeTimers()
      vi.setSystemTime(at(17, 40))
    })
    afterEach(() => vi.useRealTimers())
    const show = (d = dashboard()) => {
      function Host() {
        const [data, setData] = useState(d)
        return <Dashboard dashboard={data} catalog={catalog} onReset={vi.fn()} onChange={(next) => setData((prev) => ({ ...prev, ...next }))} />
      }
      return render(<Host />)
    }

    it('starts the reminders from now, and a reload keeps the same time', () => {
      const { unmount } = show()
      expect(screen.getByRole('note')).toHaveTextContent('next at 06:40 PM')
      unmount()
      vi.setSystemTime(at(17, 50))
      show()
      expect(screen.getByRole('note')).toHaveTextContent('next at 06:40 PM')
    })

    it('stays quiet when breaks were already taken today', () => {
      const d = dashboard()
      d.today.done_count = 3
      show(d)
      expect(screen.getByRole('note')).toHaveTextContent('no more reminders today')
    })

    it('stays quiet when the app was left open since the working day', () => {
      vi.setSystemTime(at(16, 30))
      show()
      vi.setSystemTime(at(17, 40))
      fireEvent.focus(window)
      expect(localStorage.getItem('deskbloom-opened-at')).toBeNull()
    })

    it('makes a pretend clock obvious, and goes back to real time in one click', async () => {
      vi.useRealTimers()
      vi.useFakeTimers({ shouldAdvanceTime: true })
      vi.setSystemTime(at(17, 40))
      setSimulatedTime(new Date(2026, 11, 10, 9, 0))
      api.dashboard.mockResolvedValue(dashboard())
      show()
      expect(screen.getByText(/This is not the real time/)).toHaveTextContent('9 Dec')
      fireEvent.click(screen.getByText('Snooze'))
      fireEvent.click(screen.getByText('Go back to real time'))
      await waitFor(() => expect(screen.getByRole('note')).toHaveTextContent('next at 06:40 PM'))
      expect(isSimulated()).toBe(false)
      expect(screen.queryByText(/This is not the real time/)).not.toBeInTheDocument()
      expect(localStorage.getItem('mindful-minion-snooze-until')).toBeNull()
    })

    it('waits for the first look when the window starts hidden', () => {
      focused.mockReturnValue(false)
      show()
      expect(screen.getByRole('note')).toHaveTextContent('no more reminders today')
      fireEvent.focus(window)
      expect(screen.getByRole('note')).toHaveTextContent('next at 06:40 PM')
    })
  })

  describe('focus mode', () => {
    beforeEach(() => localStorage.removeItem('deskbloom-focus-until'))

    it('pauses reminders for a while, and they come back afterwards', () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2026, 11, 9, 9, 30))
      setup()
      expect(screen.getByRole('note')).toHaveTextContent('next at 10:00')
      fireEvent.click(screen.getByText(/Pause reminders/))
      fireEvent.click(screen.getByText('Cancel'))
      fireEvent.click(screen.getByText(/Pause reminders/))
      fireEvent.click(screen.getByText('1 hour'))
      expect(screen.getByRole('note')).toHaveTextContent(/focus mode until 10:30.*reminders paused/)
      expect(localStorage.getItem('deskbloom-focus-until')).not.toBeNull()
      // The 10:00 reminder is held back; the 11:00 one stays.
      const times = scheduleAt.mock.calls.map(([when]) => when.getHours() * 60 + when.getMinutes())
      expect(times).toContain(10 * 60 + 30)
      const ends = scheduleAt.mock.calls.find(([when]) => when.getHours() === 10 && when.getMinutes() === 30)[1]
      act(() => ends())
      expect(screen.getByRole('note')).not.toHaveTextContent('focus mode')
      expect(localStorage.getItem('deskbloom-focus-until')).toBeNull()
      vi.useRealTimers()
    })

    it('can end early, and shows the 30-minute and 2-hour choices', () => {
      setup()
      fireEvent.click(screen.getByText(/Pause reminders/))
      expect(screen.getByText('30 min')).toBeInTheDocument()
      fireEvent.click(screen.getByText('2 hours'))
      fireEvent.click(screen.getByText('End focus mode'))
      expect(screen.getByText(/Pause reminders/)).toBeInTheDocument()
    })
  })

  describe('Pip comes alive', () => {
    it('wiggles, boops and says a line when tapped', () => {
      vi.useFakeTimers()
      setup()
      fireEvent.click(screen.getByRole('button', { name: 'Say hi to Pip' }))
      expect(screen.getByRole('img')).toHaveClass('minion--wiggle')
      expect(playBoop).toHaveBeenCalled()
      const first = screen.getByText((_, el) => el?.classList?.contains('pip-bubble')).textContent
      fireEvent.click(screen.getByRole('button', { name: 'Say hi to Pip' }))
      const second = document.querySelector('.pip-bubble').textContent
      expect(second).not.toBe(first)
      act(() => vi.advanceTimersByTime(3500))
      expect(document.querySelector('.pip-bubble')).toBeNull()
      vi.useRealTimers()
    })

    const face = () => document.querySelector('.companion .minion-face').getAttribute('data-mood')

    it('looks surprised when tapped and proud after a break', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      vi.setSystemTime(new Date(2026, 11, 9, 10, 0))
      api.checkIn.mockResolvedValue({ leveled_up: false, reached_max: false, minion: minion({ done: 1 }) })
      setup(dashboard({ minion: minion({ stage: 'sapling' }) }))
      expect(face()).toBe('happy')
      fireEvent.click(screen.getByRole('button', { name: 'Say hi to Pip' }))
      expect(face()).toBe('surprised')
      fireEvent.click(screen.getByText('I did it'))
      await waitFor(() => expect(face()).toBe('proud'))
      vi.useRealTimers()
    })

    it('gets a little sleepy late in the afternoon', () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2026, 11, 9, 16, 30))
      setup()
      expect(face()).toBe('sleepy')
      vi.useRealTimers()
    })

    it('rests cosily on a day off or a skipped day', () => {
      const { unmount } = setup(dashboard({ today: { ...dashboard().today, workday: false } }))
      expect(face()).toBe('rest')
      unmount()
      setup(dashboard({ today: { ...dashboard().today, skipped: true } }))
      expect(face()).toBe('rest')
    })

    it('stays quiet when sounds are off', () => {
      setup(withProfile({ sounds_enabled: false }))
      fireEvent.click(screen.getByRole('button', { name: 'Say hi to Pip' }))
      expect(playBoop).not.toHaveBeenCalled()
    })

    it('does the break with you while the timer runs', () => {
      vi.useFakeTimers()
      setup()
      fireEvent.click(screen.getByText(/Start 1-min timer/))
      expect(screen.getByRole('img')).toHaveClass('minion--act-water')
      expect(screen.getByText('Pip is sipping water with you 💧')).toBeInTheDocument()
      // A tap during the break keeps Pip sipping, with a line on top.
      fireEvent.click(screen.getByRole('button', { name: 'Say hi to Pip' }))
      expect(screen.getByRole('img')).toHaveClass('minion--act-water')
      for (let i = 0; i < 60; i++) act(() => vi.advanceTimersByTime(1000))
      expect(screen.getByRole('img')).not.toHaveClass('minion--act-water')
      expect(screen.queryByText(/sipping water/)).toBeNull()
      vi.useRealTimers()
    })

    it('counts breaths for a breathing break', () => {
      vi.useFakeTimers()
      const d = dashboard()
      d.habit = { ...d.habit, kind: 'breathe', title: 'Deep breathing' }
      setup(d)
      fireEvent.click(screen.getByText(/Start 1-min timer/))
      expect(screen.getByText('Breathe in…')).toBeInTheDocument()
      act(() => vi.advanceTimersByTime(4000))
      expect(screen.getByText('Hold…')).toBeInTheDocument()
      act(() => vi.advanceTimersByTime(4000))
      expect(screen.getByText('Breathe out slowly…')).toBeInTheDocument()
      vi.useRealTimers()
    })

    it('shows the orchard', () => {
      setup(dashboard({ orchard: { total: 1, trees: [{ date: '2026-12-08', kind: 'water', emoji: '💧', breaks: 7 }] } }))
      expect(screen.getByRole('region', { name: "Pip's orchard" })).toBeInTheDocument()
      expect(screen.getByText(/1 fully grown day so far/)).toBeInTheDocument()
    })
  })

  describe('growing through the day', () => {
    it('plays a small ting each time Pip grows a step', async () => {
      api.checkIn.mockResolvedValue({ leveled_up: false, reached_max: false, minion: minion({ done: 2 }) })
      const { onChange } = setup()
      fireEvent.click(screen.getByText('I did it'))
      await waitFor(() => expect(onChange).toHaveBeenCalled())
      expect(api.checkIn).toHaveBeenCalledWith('done')
      expect(playGrow).toHaveBeenCalled()
      expect(screen.getByRole('img')).toHaveAttribute('data-animation', 'dance')
    })

    it('plays the level-up track when Pip reaches a new stage', async () => {
      api.checkIn.mockResolvedValue({ leveled_up: true, reached_max: false })
      setup()
      fireEvent.click(screen.getByText('I did it'))
      await waitFor(() => expect(playLevelUp).toHaveBeenCalled())
      expect(screen.getByRole('img')).toHaveAttribute('data-animation', 'levelup')
    })

    it('celebrates with the ringtone after the last break of the day', async () => {
      api.checkIn.mockResolvedValue({ leveled_up: true, reached_max: true })
      setup()
      fireEvent.click(screen.getByText('I did it'))
      await screen.findByText(/Pip is fully grown/)
      expect(playCelebration).toHaveBeenCalled()
      fireEvent.click(screen.getByText('Yay!'))
      expect(screen.queryByText(/Pip is fully grown/)).not.toBeInTheDocument()
    })

    it('stays silent when sounds are muted', async () => {
      api.checkIn.mockResolvedValue({ leveled_up: false, reached_max: false })
      const { onChange } = setup(withProfile({ sounds_enabled: false }))
      fireEvent.click(screen.getByText('I did it'))
      await waitFor(() => expect(onChange).toHaveBeenCalled())
      api.checkIn.mockResolvedValue({ leveled_up: true, reached_max: false })
      fireEvent.click(screen.getByText('I did it'))
      await waitFor(() => expect(onChange).toHaveBeenCalledTimes(2))
      api.checkIn.mockResolvedValue({ leveled_up: true, reached_max: true })
      fireEvent.click(screen.getByText('I did it'))
      await screen.findByText(/Pip is fully grown/)
      expect(playGrow).not.toHaveBeenCalled()
      expect(playLevelUp).not.toHaveBeenCalled()
      expect(playCelebration).not.toHaveBeenCalled()
    })

    it('mutes and unmutes from the top bar', async () => {
      api.updateProfile.mockResolvedValue({ profile: {} })
      const { onChange } = setup()
      fireEvent.click(screen.getByLabelText('Mute sounds'))
      await waitFor(() => expect(api.updateProfile).toHaveBeenCalledWith({ sounds_enabled: false }))
      expect(onChange).toHaveBeenCalled()
    })

    it('shows the unmute button when muted', () => {
      setup(withProfile({ sounds_enabled: false }))
      expect(screen.getByLabelText('Turn sounds on')).toHaveAttribute('aria-pressed', 'true')
    })

    it('lets you celebrate again when already fully grown today', () => {
      const d = dashboard({ minion: minion({ max: true, stage: 'minion', progress_percent: 100, done: 7 }) })
      d.habit.minions_grown = 1
      setup(d)
      expect(screen.getByText('Fully grown days: 1')).toBeInTheDocument()
      fireEvent.click(screen.getByText('Celebrate again'))
      expect(screen.getByText(/Pip is fully grown/)).toBeInTheDocument()
    })
  })

  it('"Not today" hugs, saves a note and schedules a reminder for the next workday', async () => {
    api.checkIn.mockResolvedValue({ check_in: { id: 7 } })
    api.addNote.mockResolvedValue({})
    api.remindAt.mockResolvedValue({ habit: {} })
    const { onChange } = setup()

    fireEvent.click(screen.getByRole('button', { name: 'Not today' }))
    await screen.findByText(/Rest is part of growing/)
    expect(api.checkIn).toHaveBeenCalledWith('skipped')
    expect(screen.getByRole('img')).toHaveAttribute('data-animation', 'hug')

    fireEvent.click(screen.getByText('Add a note'))
    fireEvent.change(screen.getByLabelText('What got in the way?'), { target: { value: 'Busy' } })
    fireEvent.click(screen.getByText('Save note'))
    await waitFor(() => expect(api.addNote).toHaveBeenCalledWith(7, 'Busy'))

    fireEvent.click(screen.getByText(/Remind me/))
    await waitFor(() => expect(api.remindAt).toHaveBeenCalled())
    expect(new Date(api.remindAt.mock.calls[0][0]).getHours()).toBe(10) // first reminder of the day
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
    fireEvent.click(screen.getByRole('button', { name: 'Not today' }))
    fireEvent.click(await screen.findByText('Remind me Monday at 10:00'))
    await waitFor(() => expect(api.remindAt).toHaveBeenCalled())
    expect(new Date(api.remindAt.mock.calls[0][0]).getDay()).toBe(1)
    vi.useRealTimers()
  })

  it('uses the work start when there are no reminder slots', () => {
    setup(withProfile({ reminder_slots: [] }))
    expect(screen.getByText('I did it')).toBeInTheDocument()
  })

  it('shows API errors', async () => {
    api.checkIn.mockRejectedValue(new Error('You\'re resting today'))
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Not today' }))
    expect(await screen.findByRole('alert')).toHaveTextContent("You're resting today")
  })

  it('snoozes and brings the reminder back later', () => {
    setup()
    fireEvent.click(screen.getByText('Snooze'))
    expect(screen.getByRole('status')).toHaveTextContent(/Snoozed\. I'll remind you again at/)
    expect(screen.getByText(/Snoozed until/)).toBeDisabled()
    expect(screen.getByText('I did it')).toBeEnabled()
    const [when, fire] = scheduleAt.mock.calls.at(-1)
    expect(when.getTime() - Date.now()).toBeGreaterThan(14 * 60_000)
    act(() => fire())
    expect(screen.getByText(/Pip holds up a note/)).toBeInTheDocument()
    expect(showNotification).toHaveBeenCalled()
    expect(screen.getByText('Snooze')).toBeEnabled()
    expect(localStorage.getItem('mindful-minion-snooze-until')).toBeNull()
  })

  it('keeps a snooze after a page reload, and can cancel it', () => {
    const { unmount } = setup()
    fireEvent.click(screen.getByText('Snooze'))
    unmount()
    setup()
    expect(screen.getByText(/Snoozed until/)).toBeDisabled()
    fireEvent.click(screen.getByText('Cancel snooze'))
    expect(screen.getByText('Snooze')).toBeEnabled()
    expect(screen.queryByText(/Snoozed\./)).not.toBeInTheDocument()
  })

  it('forgets an old snooze that has already passed', () => {
    localStorage.setItem('mindful-minion-snooze-until', new Date(Date.now() - 60_000).toISOString())
    setup()
    expect(screen.getByText('Snooze')).toBeEnabled()
  })

  it('clears the snooze on "I did it"', async () => {
    api.checkIn.mockResolvedValue({ leveled_up: false, reached_max: false })
    setup()
    fireEvent.click(screen.getByText('Snooze'))
    fireEvent.click(screen.getByText('I did it'))
    await waitFor(() => expect(screen.getByText('Snooze')).toBeEnabled())
  })

  it('drops the snooze when the day is no longer open', () => {
    localStorage.setItem('mindful-minion-snooze-until', new Date(Date.now() + 60_000).toISOString())
    setup(dashboard({ today: { workday: true, done_count: 0, goal: 7, complete: false, skipped: true, checked_in: true } }))
    expect(localStorage.getItem('mindful-minion-snooze-until')).toBeNull()
  })

  it('uses the quick test wait for the snooze in test mode', () => {
    setup(withProfile({ test_wait_minutes: 1 }))
    fireEvent.click(screen.getByText('Snooze'))
    const [when] = scheduleAt.mock.calls.at(-1)
    expect(Math.round((when.getTime() - Date.now()) / 1000)).toBe(60)
  })

  it('leaves the system reminder to the corner Pip in the desktop app', async () => {
    window.deskbloom = { openMain: vi.fn(), showMenu: vi.fn() }
    api.cancelReminder.mockResolvedValue({ habit: { remind_at: null } })
    const d = dashboard()
    d.habit.remind_at = new Date(Date.now() + 60_000).toISOString()
    setup(d)
    const call = scheduleAt.mock.calls.find(([when]) => when.toISOString() === d.habit.remind_at)
    await act(async () => call[1]())
    expect(screen.getByRole('alert')).toHaveTextContent('Pip holds up a note')
    expect(showNotification).not.toHaveBeenCalled()
    expect(playChime).not.toHaveBeenCalled()
    delete window.deskbloom
  })

  it('fires the "remind me" notification and clears it', async () => {
    api.cancelReminder.mockResolvedValue({ habit: { remind_at: null } })
    const d = dashboard()
    d.habit.remind_at = new Date(Date.now() + 60_000).toISOString()
    const { onChange } = setup(d)
    expect(screen.getByText(/Reminder set for/)).toBeInTheDocument()
    const call = scheduleAt.mock.calls.find(([when]) => when.toISOString() === d.habit.remind_at)
    await act(async () => call[1]())
    expect(showNotification).toHaveBeenCalledWith('It\x27s time to drink water!', expect.stringContaining('drink water'), { silent: false })
    expect(api.cancelReminder).toHaveBeenCalled()
    expect(onChange).toHaveBeenCalled()
  })

  describe('reminders through the day', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 11, 9, 8, 0)) // Wednesday 08:00
    })
    afterEach(() => vi.useRealTimers())

    it('schedules a reminder every hour and shows the next one', () => {
      setup()
      expect(screen.getByRole('note')).toHaveTextContent('every 60 minutes · next at 10:00')
      expect(scheduleAt.mock.calls.map(([d]) => d.getHours())).toEqual([10, 11, 12, 13, 14, 15, 16])
      act(() => scheduleAt.mock.calls[0][1]())
      expect(screen.getByRole('alert')).toHaveTextContent(/Time for drink water/)
    })

    it('stops reminding once today\'s minion is fully grown', () => {
      setup(dashboard({ today: { workday: true, done_count: 7, goal: 7, complete: true, skipped: false, checked_in: true } }))
      expect(screen.queryByRole('note')).not.toBeInTheDocument()
      expect(scheduleAt).not.toHaveBeenCalled()
    })

    it('stops reminding after "Not today"', () => {
      setup(dashboard({ today: { workday: true, done_count: 0, goal: 7, complete: false, skipped: true, checked_in: true } }))
      expect(scheduleAt).not.toHaveBeenCalled()
    })

    it('after "I did it", reminds only when the next break opens, with a ding, and unlocks', async () => {
      vi.setSystemTime(new Date(2026, 11, 9, 10, 0))
      const d = dashboard()
      d.today = { ...d.today, done_count: 1, next_break_at: new Date(2026, 11, 9, 10, 2).toISOString() }
      api.dashboard.mockResolvedValue(dashboard())
      const { onChange } = setup(d)
      expect(screen.getByRole('note')).toHaveTextContent('next at 10:02')
      expect(scheduleAt.mock.calls.map(([t]) => `${t.getHours()}:${t.getMinutes()}`)).toEqual(['10:2', '11:0', '12:0', '13:0', '14:0', '15:0', '16:0'])

      act(() => scheduleAt.mock.calls[0][1]())
      expect(screen.getByRole('alert')).toHaveTextContent(/Time for drink water/)
      expect(playChime).toHaveBeenCalled()
      expect(showNotification).toHaveBeenCalledWith("It's time to drink water!", expect.any(String), { silent: false })
      await waitFor(() => expect(onChange).toHaveBeenCalled())

      api.dashboard.mockClear()
      act(() => scheduleAt.mock.calls[1][1]())
      expect(api.dashboard).not.toHaveBeenCalled()
    })

    it('reminds silently when sounds are muted', () => {
      setup(withProfile({ sounds_enabled: false }))
      act(() => scheduleAt.mock.calls[0][1]())
      expect(playChime).not.toHaveBeenCalled()
      expect(showNotification).toHaveBeenCalledWith("It's time to drink water!", expect.any(String), { silent: true })
    })

    it('holds the regular reminders while snoozed', () => {
      vi.setSystemTime(new Date(2026, 11, 9, 9, 50))
      setup()
      fireEvent.click(screen.getByText('Snooze')) // 15 minutes: until 10:05
      expect(screen.getByRole('note')).toHaveTextContent('snoozed until 10:05')
      const hours = scheduleAt.mock.calls.slice(-7).map(([d]) => d.getHours() * 100 + d.getMinutes())
      expect(hours).toEqual([1100, 1200, 1300, 1400, 1500, 1600, 1005])
    })

    it('says when no reminders are left today', () => {
      vi.setSystemTime(new Date(2026, 11, 9, 16, 50))
      setup()
      expect(screen.getByRole('note')).toHaveTextContent('no more reminders today')
    })

    it('connects Google Calendar and also reminds after meetings', async () => {
      connectCalendar.mockResolvedValue('tok')
      fetchTodaysMeetings.mockResolvedValue([{ title: 'Stand-up', end: new Date(2026, 11, 9, 9, 30) }])
      setup(withProfile({ remind_after_meetings: true }))
      expect(screen.getByRole('note')).toHaveTextContent('every 60 minutes and after meetings')

      savedToken.mockReturnValue('tok')
      fireEvent.click(screen.getByText('Connect Google Calendar'))
      expect(await screen.findByText(/Google Calendar connected · 1 meeting today/)).toBeInTheDocument()
      await waitFor(() => expect(scheduleAt.mock.calls.some(([d]) => d.getHours() === 9 && d.getMinutes() === 35)).toBe(true))
    })

    it('counts several meetings', async () => {
      savedToken.mockReturnValue('tok')
      fetchTodaysMeetings.mockResolvedValue([{ end: new Date(2026, 11, 9, 9, 30) }, { end: new Date(2026, 11, 9, 11, 30) }])
      setup(withProfile({ remind_after_meetings: true }))
      expect(await screen.findByText(/2 meetings today/)).toBeInTheDocument()
    })

    it('shows calendar errors', async () => {
      savedToken.mockReturnValue('tok')
      fetchTodaysMeetings.mockRejectedValue(new Error('Google Calendar session expired. Please connect again.'))
      setup(withProfile({ remind_after_meetings: true }))
      expect(await screen.findByRole('alert')).toHaveTextContent(/expired/)
      expect(screen.getByText('Connect Google Calendar')).toBeInTheDocument()
    })

    it('shows a refused connection', async () => {
      connectCalendar.mockRejectedValue(new Error('access_denied'))
      setup(withProfile({ remind_after_meetings: true }))
      fireEvent.click(screen.getByText('Connect Google Calendar'))
      expect(await screen.findByRole('alert')).toHaveTextContent('access_denied')
    })

    it('says nothing about meetings where Google Calendar cannot work', () => {
      calendarAvailable.mockReturnValue(false)
      setup(withProfile({ remind_after_meetings: true }))
      expect(screen.queryByText(/Google Calendar/)).not.toBeInTheDocument()
      expect(screen.getByRole('note')).not.toHaveTextContent('after meetings')
    })
  })

  it('opens reports and comes back', async () => {
    api.report.mockResolvedValue(report())
    setup()
    fireEvent.click(screen.getByLabelText('Reports'))
    expect(await screen.findByText('Pip noticed')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Back'))
    expect(screen.getByText('I did it')).toBeInTheDocument()
  })

  it('opens settings and saves profile and habit changes', async () => {
    api.updateHabit.mockResolvedValue({ habit: {} })
    api.updateProfile.mockResolvedValue({ profile: {} })
    const { onChange } = setup()
    fireEvent.click(screen.getByLabelText('Open settings'))
    fireEvent.click(screen.getByRole('radio', { name: /Short walk/ }))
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
    expect(screen.getByText('I did it')).toBeInTheDocument()
  })

  describe('test mode', () => {
    it('shows the test panel only when the server allows it', () => {
      setup()
      expect(screen.queryByText(/Test mode/)).not.toBeInTheDocument()
    })

    it('shows the panel and a banner while pretending', () => {
      localStorage.setItem('mindful-minion-test-offset', String(48 * 3600 * 1000))
      render(<Dashboard dashboard={dashboard()} catalog={{ ...catalog, test_mode: true }} onChange={vi.fn()} onReset={vi.fn()} />)
      expect(screen.getByText(/Test mode: pretending it's/)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Test mode/ })).toBeInTheDocument()
    })
  })
})
