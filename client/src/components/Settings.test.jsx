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
    fireEvent.change(screen.getByLabelText('End'), { target: { value: '16:00' } })
    fireEvent.change(screen.getByLabelText('Snooze (minutes)'), { target: { value: '30' } })
    fireEvent.click(screen.getByLabelText('Music while doing the task'))
    fireEvent.click(screen.getByText('Save'))

    await waitFor(() => expect(p.onClose).toHaveBeenCalled())
    expect(p.onSaveHabit).toHaveBeenCalledWith({ duration_minutes: 3 })
    expect(p.onSaveProfile).toHaveBeenCalledWith(
      expect.objectContaining({ workdays: [2, 3, 4, 5, 6], reminder_time: '11:30', work_start: '08:00', work_end: '16:00', snooze_minutes: 30, music_enabled: false }),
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
