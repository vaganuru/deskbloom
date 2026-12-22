import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import Settings from './Settings.jsx'
import { setLanguage } from '../lib/i18n.js'
import { catalog, dashboard } from '../test/fixtures.js'

vi.mock('../lib/notifications.js', () => ({
  askNotificationPermission: vi.fn().mockResolvedValue('granted'),
  notificationPermission: vi.fn(() => 'default'),
}))
import { notificationPermission } from '../lib/notifications.js'

function setup(data = dashboard()) {
  const props = { dashboard: data, catalog, onSaveProfile: vi.fn(), onSaveHabit: vi.fn(), onReset: vi.fn(), onClose: vi.fn() }
  render(<Settings {...props} />)
  return props
}

describe('Settings', () => {
  it('changes duration, workdays, hours, interval, snooze, music and sounds', async () => {
    const p = setup()
    fireEvent.click(screen.getByRole('radio', { name: '3 min' }))
    fireEvent.click(screen.getByText('Mon'))
    fireEvent.click(screen.getByText('Sat'))
    fireEvent.change(screen.getByLabelText('Start'), { target: { value: '08:00' } })
    fireEvent.change(screen.getByLabelText('End'), { target: { value: '16:30' } })
    fireEvent.click(screen.getByRole('radio', { name: '90 min' }))
    expect(screen.getByText('5 breaks a day: 09:30, 11:00, 12:30, 14:00, 15:30')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Snooze (minutes)'), { target: { value: '30' } })
    fireEvent.click(screen.getByLabelText('Music while doing the task'))
    fireEvent.click(screen.getByLabelText('Growth sounds and celebration'))
    fireEvent.click(screen.getByText('Save'))

    await waitFor(() => expect(p.onClose).toHaveBeenCalled())
    expect(p.onSaveHabit).toHaveBeenCalledWith({ duration_minutes: 3 })
    expect(p.onSaveProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        workdays: [2, 3, 4, 5, 6], work_start: '08:00', work_end: '16:30', reminder_interval_minutes: 90,
        snooze_minutes: 30, music_enabled: false, sounds_enabled: false,
      }),
    )
  })

  it('offers Google Calendar only where it can work', () => {
    setup()
    expect(screen.queryByText(/Google Calendar/)).not.toBeInTheDocument()
  })

  it('turns on reminders after meetings with a buffer', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-id')
    const p = setup()
    expect(screen.queryByLabelText('Minutes after a meeting ends')).not.toBeInTheDocument()
    fireEvent.click(screen.getByLabelText(/Also remind me after/))
    fireEvent.change(screen.getByLabelText('Minutes after a meeting ends'), { target: { value: '10' } })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(p.onSaveProfile).toHaveBeenCalled())
    expect(p.onSaveProfile.mock.calls[0][0]).toMatchObject({ remind_after_meetings: true, meeting_buffer_minutes: 10 })
    vi.unstubAllEnvs()
  })

  it('says "break" for a single reminder', () => {
    setup()
    fireEvent.change(screen.getByLabelText('End'), { target: { value: '10:30' } })
    expect(screen.getByText('1 break a day: 10:00')).toBeInTheDocument()
  })

  it('blocks working hours shorter than the interval', () => {
    setup()
    fireEvent.change(screen.getByLabelText('End'), { target: { value: '09:30' } })
    expect(screen.getByText(/longer than the reminder interval/)).toBeInTheDocument()
    expect(screen.getByText('Save')).toBeDisabled()
    fireEvent.change(screen.getByLabelText('End'), { target: { value: '08:00' } })
    expect(screen.getByText('Save')).toBeDisabled()
  })

  it('does not touch the habit when nothing changed', async () => {
    const p = setup()
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(p.onSaveProfile).toHaveBeenCalled())
    expect(p.onSaveHabit).not.toHaveBeenCalled()
  })

  it('shows every habit as a card with the chosen one ticked', () => {
    setup()
    const water = screen.getByRole('radio', { name: /Drink water/ })
    expect(water).toHaveAttribute('aria-checked', 'true')
    expect(water).toHaveClass('habit-option--selected')
    expect(screen.getByRole('radio', { name: /Short walk/ })).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(water) // picking the same habit keeps its duration
    expect(screen.getByRole('radio', { name: '1 min' })).toHaveAttribute('aria-checked', 'true')
  })

  it('explains that switching habit keeps progress', () => {
    setup()
    fireEvent.click(screen.getByRole('radio', { name: /Short walk/ }))
    expect(screen.getByText(/past check-ins stay/)).toBeInTheDocument()
  })

  it('locks the habit for the day it was picked', () => {
    setup(dashboard({ today: { workday: true, done_count: 0, goal: 7, complete: false, skipped: false, checked_in: false, habit_locked: true } }))
    expect(screen.getByRole('radio', { name: /Short walk/ })).toBeDisabled()
    expect(screen.getByRole('radio', { name: /Drink water/ })).toBeEnabled()
    expect(screen.getByText('You picked Drink water today. You can change your habit tomorrow.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: '3 min' }))
    expect(screen.getByRole('radio', { name: '3 min' })).toHaveAttribute('aria-checked', 'true') // duration still changes
  })

  it('lets you change the habit on a later day, even after breaks', () => {
    setup(dashboard({ today: { workday: true, done_count: 3, goal: 7, complete: false, skipped: false, checked_in: true, habit_locked: false } }))
    expect(screen.getByRole('radio', { name: /Short walk/ })).toBeEnabled()
    expect(screen.queryByText(/change your habit tomorrow/)).not.toBeInTheDocument()
  })

  it('asks for notification permission', async () => {
    setup()
    fireEvent.click(screen.getByText('Allow'))
    expect(await screen.findByText('granted')).toBeInTheDocument()
  })

  it('explains blocked notifications', () => {
    notificationPermission.mockReturnValue('denied')
    setup()
    expect(screen.getByText(/site settings/)).toBeInTheDocument()
  })

  it('confirms before starting over', () => {
    const p = setup()
    fireEvent.click(screen.getByText('Start over'))
    fireEvent.click(screen.getByText('No'))
    expect(p.onReset).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Start over'))
    fireEvent.click(screen.getByText('Yes, start over'))
    expect(p.onReset).toHaveBeenCalled()
  })

  describe('friendlier days', () => {
    const bigCatalog = {
      ...catalog,
      habits: ['water', 'walk', 'stretch', 'rest_eyes', 'seated_stretch', 'breathe'].map((kind) => ({
        kind, title: kind, emoji: kind[0], description: '', durations: [1, 2], default_duration: 1,
      })),
    }
    const setupBig = (data = dashboard()) => {
      const props = { dashboard: data, catalog: bigCatalog, onSaveProfile: vi.fn(), onSaveHabit: vi.fn(), onReset: vi.fn(), onClose: vi.fn() }
      render(<Settings {...props} />)
      return props
    }

    beforeEach(() => {
      localStorage.clear()
      document.documentElement.className = ''
    })

    it('adds habits to the daily mix, up to four', async () => {
      const p = setupBig()
      const mix = screen.getByRole('group', { name: 'Daily mix' })
      const option = (name) => within(mix).getByRole('button', { name })
      expect(within(mix).queryByRole('button', { name: 'water' })).toBeNull() // not the main habit
      for (const kind of ['walk', 'stretch', 'rest_eyes', 'seated_stretch']) fireEvent.click(option(kind))
      expect(option('breathe')).toBeDisabled()
      fireEvent.click(option('walk'))
      expect(option('breathe')).toBeEnabled()
      expect(screen.getByText(/Your day: water → stretch → rest_eyes → seated_stretch → and around again/)).toBeInTheDocument()
      fireEvent.click(screen.getByText('Save'))
      await waitFor(() => expect(p.onSaveProfile).toHaveBeenCalled())
      expect(p.onSaveProfile.mock.calls[0][0].mix_kinds).toEqual(['stretch', 'rest_eyes', 'seated_stretch'])
    })

    it('uses the main habit, not the one taking its turn now', () => {
      const d = dashboard({ main_habit: { ...dashboard().habit, kind: 'walk', title: 'walk', duration_minutes: 2 } })
      d.habit = { ...d.habit, kind: 'stretch' }
      setupBig(d)
      expect(screen.getByRole('radio', { name: /walk/, checked: true })).toBeInTheDocument()
    })

    it('sets quiet hours, which leave out reminders', async () => {
      const p = setup()
      fireEvent.click(screen.getByLabelText(/Quiet hours/))
      expect(screen.getByText('6 breaks a day: 10:00, 11:00, 12:00, 14:00, 15:00, 16:00')).toBeInTheDocument()
      fireEvent.change(screen.getByLabelText('Quiet from'), { target: { value: '12:00' } })
      fireEvent.change(screen.getByLabelText('Until'), { target: { value: '11:00' } })
      expect(screen.getByText(/end after the start/)).toBeInTheDocument()
      expect(screen.getByText('Save')).toBeDisabled()
      fireEvent.change(screen.getByLabelText('Until'), { target: { value: '13:00' } })
      fireEvent.click(screen.getByText('Save'))
      await waitFor(() => expect(p.onSaveProfile).toHaveBeenCalled())
      expect(p.onSaveProfile.mock.calls[0][0]).toMatchObject({ quiet_start: '12:00', quiet_end: '13:00' })
    })

    it('turns quiet hours off', async () => {
      const d = dashboard()
      Object.assign(d.profile, { quiet_start: '12:30', quiet_end: '13:30' })
      const p = setup(d)
      fireEvent.click(screen.getByLabelText(/Quiet hours/))
      expect(screen.queryByLabelText('Quiet from')).toBeNull()
      fireEvent.click(screen.getByText('Save'))
      await waitFor(() => expect(p.onSaveProfile).toHaveBeenCalled())
      expect(p.onSaveProfile.mock.calls[0][0]).toMatchObject({ quiet_start: null, quiet_end: null, mix_kinds: [] })
    })

    it('saves larger text and calmer motion on this device', async () => {
      const p = setup()
      fireEvent.click(screen.getByLabelText('Larger text'))
      fireEvent.click(screen.getByLabelText(/Calmer motion/))
      fireEvent.click(screen.getByText('Save'))
      await waitFor(() => expect(p.onClose).toHaveBeenCalled())
      expect(document.documentElement).toHaveClass('large-text', 'calm-motion')
    })
  })

    it('switches the language and reloads in it', async () => {
      const onLanguageChange = vi.fn()
      const props = { dashboard: dashboard(), catalog, onSaveProfile: vi.fn(), onSaveHabit: vi.fn(), onReset: vi.fn(), onClose: vi.fn(), onLanguageChange }
      render(<Settings {...props} />)
      fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'fr' } })
      fireEvent.click(screen.getByText('Save'))
      await waitFor(() => expect(onLanguageChange).toHaveBeenCalledWith('fr'))
      expect(localStorage.getItem('deskbloom-language')).toBe('fr')
      setLanguage('en')
    })

    it('does not reload when the language stays the same', async () => {
      const onLanguageChange = vi.fn()
      const props = { dashboard: dashboard(), catalog, onSaveProfile: vi.fn(), onSaveHabit: vi.fn(), onReset: vi.fn(), onClose: vi.fn(), onLanguageChange }
      render(<Settings {...props} />)
      fireEvent.click(screen.getByText('Save'))
      await waitFor(() => expect(props.onClose).toHaveBeenCalled())
      expect(onLanguageChange).not.toHaveBeenCalled()
    })
  })
