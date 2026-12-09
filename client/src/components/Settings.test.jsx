import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import Settings from './Settings.jsx'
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

  it('turns on reminders after meetings with a buffer', async () => {
    const p = setup()
    expect(screen.queryByLabelText('Minutes after a meeting ends')).not.toBeInTheDocument()
    fireEvent.click(screen.getByLabelText(/Also remind me after/))
    fireEvent.change(screen.getByLabelText('Minutes after a meeting ends'), { target: { value: '10' } })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(p.onSaveProfile).toHaveBeenCalled())
    expect(p.onSaveProfile.mock.calls[0][0]).toMatchObject({ remind_after_meetings: true, meeting_buffer_minutes: 10 })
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
    expect(water).toHaveTextContent('☑️')
    expect(screen.getByRole('radio', { name: /Short walk/ })).toHaveTextContent('⬜')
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
    expect(screen.getByText('🔒 You picked Drink water today. You can change your habit tomorrow.')).toBeInTheDocument()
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
})
