import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { catalog, dashboard } from './test/fixtures.js'
import { ApiError } from './lib/api.js'

vi.mock('./lib/api.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    api: { catalog: vi.fn(), dashboard: vi.fn(), createProfile: vi.fn(), deleteProfile: vi.fn() },
  }
})
vi.mock('./lib/notifications.js', () => ({
  askNotificationPermission: vi.fn().mockResolvedValue('denied'),
  notificationsSupported: vi.fn(() => true),
  notificationPermission: vi.fn(() => 'denied'),
  showNotification: vi.fn(),
  scheduleAt: vi.fn(() => vi.fn()),
}))
import { api, getToken } from './lib/api.js'

beforeEach(() => {
  vi.clearAllMocks()
  api.catalog.mockResolvedValue(catalog)
})

async function onboard(user) {
  await user.click(await screen.findByText('Next'))
  await user.click(screen.getByText('Next'))
  await user.click(screen.getByText('Next'))
  await user.click(screen.getByText('Drink water'))
  await user.click(screen.getByText('Continue'))
  await user.click(screen.getByText('Next'))
  await user.click(screen.getByText('Not now'))
}

describe('App', () => {
  it('shows onboarding for a new device, then the dashboard', async () => {
    const user = userEvent.setup()
    api.createProfile.mockResolvedValue({ ...dashboard(), device_token: 'tok-1' })
    render(<App />)
    await onboard(user)
    expect(await screen.findByText('✅ I did it')).toBeInTheDocument()
    expect(getToken()).toBe('tok-1')
  })

  it('shows an error when setup fails', async () => {
    const user = userEvent.setup()
    api.createProfile.mockRejectedValue(new Error('Habit kind is not valid'))
    render(<App />)
    await onboard(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Habit kind is not valid')
  })

  it('loads the dashboard for a known device and can start over', async () => {
    const user = userEvent.setup()
    localStorage.setItem('mindful-minion-device-token', 'tok')
    api.dashboard.mockResolvedValue(dashboard())
    api.deleteProfile.mockResolvedValue(null)
    render(<App />)
    expect(await screen.findByText('Hi Tester 1!')).toBeInTheDocument()
    await user.click(screen.getByLabelText('Open settings'))
    await user.click(screen.getByText('Start over'))
    await user.click(screen.getByText('Yes, start over'))
    expect(await screen.findByText(/Welcome to/)).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('forgets an unknown device token', async () => {
    localStorage.setItem('mindful-minion-device-token', 'old')
    api.dashboard.mockRejectedValue(new ApiError(401, ['Unknown device']))
    render(<App />)
    expect(await screen.findByText(/Welcome to/)).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('shows a retry button when the server is down', async () => {
    const user = userEvent.setup()
    api.catalog.mockRejectedValueOnce(new Error('Could not reach the server'))
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server')
    await user.click(screen.getByText('Try again'))
    await waitFor(() => expect(screen.getByText(/Welcome to/)).toBeInTheDocument())
  })

  it('surfaces other dashboard errors', async () => {
    localStorage.setItem('mindful-minion-device-token', 'tok')
    api.dashboard.mockRejectedValue(new ApiError(500, ['Server error']))
    render(<App />)
    expect(await screen.findByText(/Welcome to/)).toBeInTheDocument()
  })
})
