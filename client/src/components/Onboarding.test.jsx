import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Onboarding from './Onboarding.jsx'
import { catalog } from '../test/fixtures.js'

vi.mock('../lib/notifications.js', () => ({
  askNotificationPermission: vi.fn().mockResolvedValue('granted'),
  notificationsSupported: vi.fn(() => true),
}))
import { askNotificationPermission, notificationsSupported } from '../lib/notifications.js'

// welcome -> name -> working time
async function goToPlan(user, name = 'Tester 1') {
  await user.click(screen.getByText('Next'))
  if (name) await user.type(screen.getByPlaceholderText('Friend'), name)
  await user.click(screen.getByText('Next'))
}

describe('Onboarding', () => {
  it('asks for working time first, then one habit, and creates the profile', async () => {
    const user = userEvent.setup()
    const onFinish = vi.fn().mockResolvedValue()
    render(<Onboarding catalog={catalog} onFinish={onFinish} />)

    expect(screen.getByText("Hi, I'm Pip!")).toBeInTheDocument()
    await goToPlan(user)

    expect(screen.getByText('When do you work?')).toBeInTheDocument()
    await user.click(screen.getByText('Fri')) // turn Friday off
    await user.click(screen.getByText('Sat')) // turn Saturday on
    expect(screen.getByText(/That's 7 breaks a day/)).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: '90 min' }))
    expect(screen.getByText(/That's 5 breaks a day/)).toBeInTheDocument()
    await user.click(screen.getByText('Next'))

    expect(screen.getByText(/One habit, once a day, on your workdays/)).toBeInTheDocument()
    const continueBtn = screen.getByText('Continue')
    expect(continueBtn).toBeDisabled()
    await user.click(screen.getByText('Short walk'))
    await user.click(continueBtn)

    await user.click(screen.getByText('10 min'))
    await user.click(screen.getByText('Next'))

    await user.click(screen.getByText('Allow notifications'))
    expect(askNotificationPermission).toHaveBeenCalled()
    expect(onFinish).toHaveBeenCalledWith(
      { name: 'Tester 1', work_start: '09:00', work_end: '17:00', reminder_interval_minutes: 90, workdays: [1, 2, 3, 4, 6] },
      { kind: 'walk', duration_minutes: 10 },
    )
  })

  it('checks working hours against the interval, and lets you go back', async () => {
    const user = userEvent.setup()
    render(<Onboarding catalog={catalog} onFinish={vi.fn()} />)
    await goToPlan(user)

    const end = screen.getByLabelText('End')
    await user.clear(end)
    await user.type(end, '08:00')
    expect(screen.getByText(/longer than the reminder interval/)).toBeInTheDocument()
    expect(screen.getByText('Next')).toBeDisabled()
    await user.clear(end)
    await user.type(end, '17:00')
    expect(screen.getByText('Next')).toBeEnabled()

    await user.clear(end)
    await user.type(end, '10:00')
    expect(screen.getByText(/longer than the reminder interval/)).toBeInTheDocument()
    expect(screen.getByText('Next')).toBeDisabled()
    await user.click(screen.getByRole('radio', { name: '45 min' }))
    expect(screen.getByText(/That's 1 break a day/)).toBeInTheDocument()

    await user.type(screen.getByLabelText('Start'), '07:00')
    await user.click(screen.getByText('Back'))
    await user.click(screen.getByText('Back'))
    expect(screen.getByText(/Welcome to/)).toBeInTheDocument()
  })

  it('lets you go back from the duration step', async () => {
    const user = userEvent.setup()
    render(<Onboarding catalog={catalog} onFinish={vi.fn()} />)
    await goToPlan(user, null)
    await user.click(screen.getByText('Next'))
    await user.click(screen.getByText('Drink water'))
    await user.click(screen.getByText('Continue'))
    expect(screen.getByText(/How long for/)).toBeInTheDocument()
    await user.click(screen.getByText('Back'))
    expect(screen.getByText('Pick one habit to start with')).toBeInTheDocument()
  })

  it('can skip notifications and shows errors', async () => {
    const user = userEvent.setup()
    notificationsSupported.mockReturnValue(false)
    askNotificationPermission.mockClear()
    const onFinish = vi.fn().mockResolvedValue()
    render(<Onboarding catalog={catalog} onFinish={onFinish} error="Habit kind is not included in the list" />)
    await goToPlan(user, null)
    await user.click(screen.getByText('Next'))
    await user.click(screen.getByText('Drink water'))
    await user.click(screen.getByText('Continue'))
    await user.click(screen.getByText('Next'))
    expect(screen.getByText(/does not support notifications/)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Habit kind')
    await user.click(screen.getByText('Not now'))
    expect(askNotificationPermission).not.toHaveBeenCalled()
    expect(onFinish.mock.calls[0][0].name).toBeUndefined()
  })
})
