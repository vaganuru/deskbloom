import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { catalog, dashboard } from './test/fixtures.js'
import { ApiError } from './lib/api.js'
import { announceChange } from './lib/desktop.js'

vi.mock('./lib/api.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    api: { catalog: vi.fn(), dashboard: vi.fn(), createProfile: vi.fn(), deleteProfile: vi.fn(), updateProfile: vi.fn() },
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
    api.dashboard.mockResolvedValue(dashboard())
    render(<App />)
    await onboard(user)
    expect(await screen.findByText('I did it')).toBeInTheDocument()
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

  it('shows only Pip in the desktop corner window', async () => {
    window.history.replaceState(null, '', '/?view=corner')
    localStorage.removeItem('mindful-minion-device-token')
    render(<App />)
    expect(screen.getByText(/plant your seed/)).toBeInTheDocument()
    expect(screen.queryByText('DeskBloom')).toBeNull()
    window.history.replaceState(null, '', '/')
  })

  it('tells the corner Pip when the dashboard changes', async () => {
    localStorage.setItem('mindful-minion-device-token', 'abc')
    api.dashboard.mockResolvedValue(dashboard())
    api.updateProfile.mockResolvedValue(dashboard())
    const heard = vi.fn()
    const channel = new BroadcastChannel('deskbloom')
    channel.onmessage = heard
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByLabelText('Mute sounds'))
    await waitFor(() => expect(heard).toHaveBeenCalled())
    channel.close()
    localStorage.removeItem('mindful-minion-device-token')
  })
})

describe('App left open', () => {
  afterEach(() => vi.useRealTimers())

  const onDay = (date, done) => dashboard({ today: { ...dashboard().today, date, done_count: done } })

  it('starts the new day by itself', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 11, 9, 23, 59, 50))
    localStorage.setItem('mindful-minion-device-token', 'tok')
    api.dashboard.mockResolvedValue(onDay('2026-12-09', 3))
    render(<App />)
    expect(await screen.findByText(/break 4 of 7/)).toBeInTheDocument()
    api.dashboard.mockResolvedValue(onDay('2026-12-10', 0))
    await act(async () => {}) // the day check is running now
    await act(async () => vi.advanceTimersByTime(31_000))
    expect(await screen.findByText(/break 1 of 7/)).toBeInTheDocument()
  })

  it('follows another tab, also when it starts over', async () => {
    localStorage.setItem('mindful-minion-device-token', 'tok')
    api.dashboard.mockResolvedValue(onDay('2026-12-09', 0))
    render(<App />)
    await screen.findByText(/break 1 of 7/)
    api.dashboard.mockResolvedValue(onDay('2026-12-09', 1))
    announceChange()
    expect(await screen.findByText(/break 2 of 7/)).toBeInTheDocument()
    api.dashboard.mockRejectedValue(new ApiError(401, ['gone']))
    announceChange()
    expect(await screen.findByText(/Welcome to/)).toBeInTheDocument()
  })
})
