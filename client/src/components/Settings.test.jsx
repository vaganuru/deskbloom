import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import Settings from './Settings.jsx'
import { catalog, dashboard } from '../test/fixtures.js'

vi.mock('../lib/notifications.js', () => ({
  askNotificationPermission: vi.fn().mockResolvedValue('granted'),
  notificationPermission: vi.fn(() => 'default'),
}))
import { notificationPermission } from '../lib/notifications.js'

function setup() {
  const props = { dashboard: dashboard(), catalog, onSaveProfile: vi.fn(), onSaveHabit: vi.fn(), onReset: vi.fn(), onClose: vi.fn() }
  render(<Settings {...props} />)
  return props
}

describe('Settings', () => {
  it('changes duration, workdays, times, snooze and music', async () => {
    const p = setup()
    fireEvent.change(screen.getByLabelText('Duration (minutes)'), { target: { value: '3' } })
    fireEvent.click(screen.getByText('Mon'))
    fireEvent.click(screen.getByText('Sat'))
    fireEvent.change(screen.getByLabelText('Daily reminder'), { target: { value: '11:30' } })
    fireEvent.change(screen.getByLabelText('Start'), { target: { value: '08:00' } })
    fireEvent.change(screen.getByLabelText('End'), { target: { value: '16:30' } })
    fireEvent.change(screen.getByLabelText('Snooze (minutes)'), { target: { value: '30' } })
    fireEvent.click(screen.getByLabelText('Music while doing the task'))
    fireEvent.click(screen.getByText('Save'))

    await waitFor(() => expect(p.onClose).toHaveBeenCalled())
    expect(p.onSaveHabit).toHaveBeenCalledWith({ duration_minutes: 3 })
    expect(p.onSaveProfile).toHaveBeenCalledWith(
      expect.objectContaining({ workdays: [2, 3, 4, 5, 6], reminder_time: '11:30', work_start: '08:00', work_end: '16:30', snooze_minutes: 30, music_enabled: false }),
    )
  })

  it('does not touch the habit when nothing changed', async () => {
    const p = setup()
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(p.onSaveProfile).toHaveBeenCalled())
    expect(p.onSaveHabit).not.toHaveBeenCalled()
  })

  it('explains that switching habit keeps progress', () => {
    setup()
    fireEvent.change(screen.getByLabelText('Habit'), { target: { value: 'walk' } })
    expect(screen.getByText(/past check-ins stay/)).toBeInTheDocument()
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

describe('Settings rules', () => {
  it('keeps one habit per day once checked in', () => {
    const d = dashboard({ today: { workday: true, done_count: 1, skipped: false, checked_in: true } })
    render(<Settings dashboard={d} catalog={catalog} onSaveProfile={vi.fn()} onSaveHabit={vi.fn()} onReset={vi.fn()} onClose={vi.fn()} />)
    expect(screen.getByLabelText('Habit')).toBeDisabled()
    expect(screen.getByText(/switch on your next workday/)).toBeInTheDocument()
  })

  it('blocks a reminder outside working hours', () => {
    render(<Settings dashboard={dashboard()} catalog={catalog} onSaveProfile={vi.fn()} onSaveHabit={vi.fn()} onReset={vi.fn()} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Daily reminder'), { target: { value: '19:00' } })
    expect(screen.getByText(/reminders during your working hours/)).toBeInTheDocument()
    expect(screen.getByText('Save')).toBeDisabled()
  })
})

describe('Settings reminder modes', () => {
  const renderSettings = () => {
    const props = { dashboard: dashboard(), catalog, onSaveProfile: vi.fn(), onSaveHabit: vi.fn(), onReset: vi.fn(), onClose: vi.fn() }
    render(<Settings {...props} />)
    return props
  }

  it('sets 3 reminder times a day', async () => {
    const p = renderSettings()
    fireEvent.click(screen.getByRole('radio', { name: '3 times a day' }))
    fireEvent.change(screen.getByLabelText('Reminder 2'), { target: { value: '12:30' } })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(p.onSaveProfile).toHaveBeenCalled())
    expect(p.onSaveProfile.mock.calls[0][0]).toMatchObject({ reminder_mode: 'times', reminder_times: ['10:00', '12:30', '16:00'] })
  })

  it('blocks reminder times outside working hours', () => {
    renderSettings()
    fireEvent.click(screen.getByRole('radio', { name: '3 times a day' }))
    fireEvent.change(screen.getByLabelText('Reminder 3'), { target: { value: '18:00' } })
    expect(screen.getByText('Save')).toBeDisabled()
  })

  it('sets an interval', async () => {
    const p = renderSettings()
    fireEvent.click(screen.getByRole('radio', { name: 'Every 90 minutes' }))
    fireEvent.change(screen.getByLabelText('Remind me every'), { target: { value: '60' } })
    expect(screen.getByRole('radio', { name: 'Every 60 minutes' })).toBeInTheDocument()
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(p.onSaveProfile).toHaveBeenCalled())
    expect(p.onSaveProfile.mock.calls[0][0]).toMatchObject({ reminder_mode: 'interval', reminder_interval_minutes: 60 })
  })

  it('sets after-meetings with a buffer', async () => {
    const p = renderSettings()
    fireEvent.click(screen.getByRole('radio', { name: /After my meetings/ }))
    expect(screen.getByLabelText('Reminder if there are no meetings')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Minutes after a meeting ends'), { target: { value: '10' } })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(p.onSaveProfile).toHaveBeenCalled())
    expect(p.onSaveProfile.mock.calls[0][0]).toMatchObject({ reminder_mode: 'after_meetings', meeting_buffer_minutes: 10 })
  })
})
